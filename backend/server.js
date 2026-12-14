
const https = require('https');

// Temporarily check Hostinger's outbound IP
https.get('https://api.ipify.org?format=json', (response) => {
  let data = '';

  response.on('data', (chunk) => {
    data += chunk;
  });

  response.on('end', () => {
    try {
      const result = JSON.parse(data);
      console.log('HOSTINGER OUTBOUND IP:', result.ip);
    } catch (error) {
      console.error('Could not parse outbound IP:', error.message);
    }
  });

}).on('error', (error) => {
  console.error('Outbound IP lookup failed:', error.message);
});
//end

require('dotenv').config({
  path: require('path').join(__dirname, '.env'),
});

console.log('Admin environment check:', {
  emailLoaded: Boolean(process.env.ADMIN_EMAIL),
  passwordLoaded: Boolean(process.env.ADMIN_PASSWORD),
});

const express = require('express');
const cors = require('cors');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');
const { protect, adminOnly } = require('./middleware/auth');
const morgan = require('morgan');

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

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  process.env.CLIENT_URL,
  process.env.ALLOWED_ORIGINS,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
].flatMap((value) =>
  typeof value === 'string'
    ? value.split(',').map((item) => item.trim()).filter(Boolean)
    : []
);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error('Origin not allowed by CORS'));
  },
  credentials: true,
};

app.use(cors(corsOptions));
app.use(morgan('dev'));

app.use(express.json({
  limit: '10mb',
  verify: (req, res, buffer) => {
    req.rawBody = buffer;
  },
}));

app.use(express.urlencoded({ extended: true }));

// Socket.IO events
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

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Villa Da Vinci hotels API is running.',
    databaseMode: process.env.MONGODB_URI ? 'connected or available' : 'demo',
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/laundry', laundryRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/newsletter', newsletterRoutes);

// Dashboard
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
        bookings.filter((booking) => booking.status === 'Confirmed').length || 18,
      reservations: bookings.length
        ? bookings.slice(0, 5).map((booking) => ({
            guest: booking.guestName,
            room: booking.roomSlug,
            status: booking.status,
            amount: `₦${Number(booking.total || 0).toLocaleString('en-NG')}`,
          }))
        : [
            { guest: 'Chidinma Okafor', room: 'Royal Executive Room', status: 'Checked in', amount: '₦330,000' },
            { guest: 'Chukwudi Nwankwo', room: 'Classic Room', status: 'Confirmed', amount: '₦195,000' },
            { guest: 'Ifeoma Eze', room: 'Deluxe Room', status: 'Pending payment', amount: '₦225,000' },
          ],
    });
  } catch (error) {
    console.error('Dashboard error:', error);

    res.json({
      occupancy: '86%',
      revenue: '₦84.6m',
      newBookings: 142,
      pendingCheckIns: 18,
      reservations: [
        { guest: 'Chidinma Okafor', room: 'Royal Executive Room', status: 'Checked in', amount: '₦330,000' },
        { guest: 'Chukwudi Nwankwo', room: 'Classic Room', status: 'Confirmed', amount: '₦195,000' },
        { guest: 'Ifeoma Eze', room: 'Deluxe Room', status: 'Pending payment', amount: '₦225,000' },
      ],
    });
  }
});

// ========================================
// SERVE REACT / VITE FRONTEND IN PRODUCTION
// ========================================

const frontendPath = path.join(__dirname, '../frontend/dist');

if (fs.existsSync(frontendPath)) {
  app.use(express.static(frontendPath));

  // React Router fallback (Express 5 syntax)
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }

    res.sendFile(path.join(frontendPath, 'index.html'));
  });

  console.log('Frontend production files loaded:', frontendPath);
} else {
  console.warn('Frontend dist folder not found:', frontendPath);
}

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: 'Something went wrong on the server.',
  });
});

// Start server

const startServer = async () => {
  try {
    if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET must be configured in production.');
    }

    await connectDB();
    await seedDatabase();

    startNewsletterScheduler();

    server.listen(PORT, '0.0.0.0', () => {
      console.log(`Villa Da Vinci Hotel running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Application startup failed:', error.message);
    process.exit(1);
  }
};

startServer();

