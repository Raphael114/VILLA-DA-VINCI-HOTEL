
require('dotenv').config({
  path: require('path').join(__dirname, '.env'),
});

console.log('Admin environment check:', {
  emailLoaded: Boolean(process.env.ADMIN_EMAIL),
  passwordLoaded: Boolean(process.env.ADMIN_PASSWORD),
  jwtLoaded: Boolean(process.env.JWT_SECRET),
  mongoLoaded: Boolean(process.env.MONGODB_URI),
});

const express = require('express');
const cors = require('cors');
const http = require('http');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const morgan = require('morgan');

const { protect, adminOnly } = require('./middleware/auth');

const connectDB = require('./config/db');
const seedDatabase = require('./config/seed');

const authRoutes = require('./routes/authRoutes');
const roomRoutes = require('./routes/roomRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const laundryRoutes = require('./routes/laundryRoutes');
const chatRoutes = require('./routes/chatRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const newsletterRoutes = require('./routes/newsletterRoutes');

const bookingStore = require('./utils/bookingStore');
const { startNewsletterScheduler } = require('./services/newsletterService');

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;

// ========================================
// SOCKET.IO
// ========================================

const allowedOrigins = [
  process.env.CLIENT_URL,
  process.env.ALLOWED_ORIGINS,
  'https://villadavincihotel.com',
  'https://www.villadavincihotel.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]
  .filter(Boolean)
  .flatMap(value => value.split(','))
  .map(value => value.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    const normalizedOrigin = origin
      ? origin.replace(/\/+$/, '')
      : null;

    if (!normalizedOrigin || allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    return callback(
      new Error(`Origin not allowed by CORS: ${normalizedOrigin}`)
    );
  },
  credentials: true,
};

app.use(cors(corsOptions));

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// ========================================
// MIDDLEWARE
// ========================================

app.use(morgan('combined'));

app.use(express.json({
  limit: '10mb',
  verify: (req, res, buffer) => {
    req.rawBody = buffer;
  },
}));

app.use(express.urlencoded({ extended: true }));

// ========================================
// SOCKET.IO EVENTS
// ========================================

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('join-room', (room) => {
    if (room) socket.join(room);
  });

  socket.on('booking-created', (payload) => {
    io.emit('booking-update', payload);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
});

// ========================================
// HEALTH CHECK
// ========================================

app.get('/api/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'database_connecting',
    message: databaseConnected
      ? 'Villa Da Vinci Hotel API is running.'
      : 'API is running, but MongoDB is not connected yet.',
    databaseMode: databaseConnected ? 'mongodb' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// ========================================
// API ROUTES
// ========================================

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/laundry', laundryRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/newsletter', newsletterRoutes);

// ========================================
// ADMIN DASHBOARD
// ========================================

app.get('/api/dashboard', protect, adminOnly, async (req, res) => {
  try {
    const bookings = await bookingStore.listBookings();

    const revenue = bookings.reduce(
      (sum, item) => sum + (Number(item.total) || 0),
      0
    );

    res.json({
      occupancy: '86%',
      revenue: `₦${revenue ? (revenue / 1000000).toFixed(1) : '84.6'}m`,
      newBookings: bookings.length || 142,
      pendingCheckIns:
        bookings.filter(
          booking => booking.status === 'Confirmed'
        ).length || 18,
      reservations: bookings.length
        ? bookings.slice(0, 5).map(booking => ({
            guest: booking.guestName,
            room: booking.roomSlug,
            status: booking.status,
            amount: `₦${Number(
              booking.total || 0
            ).toLocaleString('en-NG')}`,
          }))
        : [
            {
              guest: 'Chidinma Okafor',
              room: 'Royal Executive Room',
              status: 'Checked in',
              amount: '₦330,000',
            },
            {
              guest: 'Chukwudi Nwankwo',
              room: 'Classic Room',
              status: 'Confirmed',
              amount: '₦195,000',
            },
            {
              guest: 'Ifeoma Eze',
              room: 'Deluxe Room',
              status: 'Pending payment',
              amount: '₦225,000',
            },
          ],
    });
  } catch (error) {
    console.error('Dashboard error:', error);

    res.status(500).json({
      message: 'Unable to load dashboard data.',
    });
  }
});

// ========================================
// FRONTEND STATIC FILES (IF AVAILABLE)
// ========================================

const frontendPath = path.join(__dirname, '../frontend/dist');

if (fs.existsSync(frontendPath)) {
  app.use(express.static(frontendPath));

  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }

    res.sendFile(path.join(frontendPath, 'index.html'));
  });

  console.log('Frontend production files loaded:', frontendPath);
} else {
  console.log(
    'Frontend dist folder not found. Backend API will run independently.'
  );
}

// ========================================
// ERROR HANDLING
// ========================================

app.use((err, req, res, next) => {
  console.error('Server error:', err.stack || err.message);

  if (res.headersSent) {
    return next(err);
  }

  res.status(err.status || 500).json({
    message: err.message || 'Something went wrong on the server.',
  });
});

// ========================================
// DATABASE INITIALIZATION
// ========================================

const initializeDatabase = async () => {
  try {
    if (
      process.env.NODE_ENV === 'production' &&
      !process.env.JWT_SECRET
    ) {
      throw new Error('JWT_SECRET must be configured in production.');
    }

    if (
      process.env.NODE_ENV === 'production' &&
      (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD)
    ) {
      throw new Error(
        'ADMIN_EMAIL and ADMIN_PASSWORD must be configured.'
      );
    }

    await connectDB();

    console.log('MongoDB initialization successful.');

    await seedDatabase();

    console.log('Database seeding completed.');

    startNewsletterScheduler();

    console.log('Newsletter scheduler initialized.');
  } catch (error) {
    console.error(
      'Database initialization failed:',
      error.message
    );

    console.error(
      'The API server remains running. Check MongoDB and environment variables.'
    );
  }
};

// ========================================
// START SERVER IMMEDIATELY
// ========================================

server.on('error', (error) => {
  console.error('HTTP server error:', error);

  if (error.code === 'EADDRINUSE') {
    console.error('The configured application port is already in use.');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('====================================');
  console.log('Villa Da Vinci Hotel API started.');
  console.log(`Port: ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('Hostinger backend server is listening.');
  console.log('====================================');

  // Connect to MongoDB after the HTTP server starts.
  initializeDatabase();
});