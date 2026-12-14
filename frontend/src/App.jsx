import { useEffect, useMemo, useState } from 'react'
import './App.css'
import API_BASE_URL from './config/api'
import { hotelData, reservations } from './data/hotelData'
import hotelLogo from './assets/logo.png'
import receptionImage from './assets/Reception.png'
import barImage from './assets/Bar.png'
import restaurantImage from './assets/Restaurant.jpeg'
import poolsideImage from './assets/Villa Chill Poolside Lounge.png'
import gymImage from './assets/Gym.png'
import ambianceImage from './assets/755373.png'
import bar3Image from './assets/bar3.jpeg'
import bar4Image from './assets/bar4.jpeg'
import room207GalleryImage from './assets/Room 207.png'
import CircleDot from 'lucide-react/icons/circle-dot'
import Dumbbell from 'lucide-react/icons/dumbbell'
import Martini from 'lucide-react/icons/martini'
import ParkingCircle from 'lucide-react/icons/parking-circle'
import ShoppingBag from 'lucide-react/icons/shopping-bag'
import Sparkles from 'lucide-react/icons/sparkles'
import UtensilsCrossed from 'lucide-react/icons/utensils-crossed'
import Waves from 'lucide-react/icons/waves'

const RESERVATION_EMAIL_WARNING_KEY = 'booking-email-warning'
const HOTEL_PHONE = '+2347044488349'
const HOTEL_EMAIL = import.meta.env.VITE_HOTEL_EMAIL || 'infovilladavincihotel@gmail.com'
const HOTEL_WHATSAPP_URL = 'https://wa.me/2347044488349?text=Hello%20Villa%20Da%20Vinci%20Hotels'
const HOTEL_ADDRESS = '14c Achi Street, Independence layout by Federal High Court Agric Bank, Enugu State, Nigeria'
const roomImages = import.meta.glob('./assets/Room *.{png,jpeg}', {
  eager: true,
  query: '?url',
  import: 'default',
})
const getRoomImage = (room) => {
  const roomNumber = String(room.roomNumber)
  if (roomNumber === '207') return roomImages['./assets/Room 207b.png']
  if (roomNumber === '108') return roomImages['./assets/Room 208.png']
  return roomImages[`./assets/Room ${roomNumber}.png`]
    || roomImages[`./assets/Room ${roomNumber}.jpeg`]
    || (roomNumber === '304' ? roomImages['./assets/Room 204.png'] : room.image)
}
const ambianceGalleryImages = [
  { src: ambianceImage, alt: 'Hotel atmosphere' },
  { src: bar3Image, alt: 'Bar lounge' },
  { src: bar4Image, alt: 'Bar interior' },
  { src: receptionImage, alt: 'Hotel reception' },
  { src: room207GalleryImage, alt: 'Room 207' },
  { src: poolsideImage, alt: 'Villa Chill Poolside Lounge' },
]
const formatNaira = (amount) => `₦${Number(amount || 0).toLocaleString('en-NG')}`
const toDateInputValue = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const dateAfterDays = (days, from = new Date()) => {
  const date = new Date(from)
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return toDateInputValue(date)
}
const todayDate = dateAfterDays(0)

const facilityIconMap = {
  waves: Waves,
  sparkles: Sparkles,
  utensils: UtensilsCrossed,
  dumbbell: Dumbbell,
  minimart: ShoppingBag,
  rooftop: Martini,
  snooker: CircleDot,
  parking: ParkingCircle,
}

function ModernIcon({ name, size = 20 }) {
  const paths = {
    waves: <><path d="M2 12c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" /><path d="M2 17c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" /></>,
    sparkles: <><path d="M12 3l1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3z" /><path d="M19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14z" /></>,
    utensils: <><path d="M7 3v8" /><path d="M4 3v5a3 3 0 006 0V3" /><path d="M7 11v10" /><path d="M17 3v18" /><path d="M17 3c3 2 3 7 0 9" /></>,
    dumbbell: <><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" /></>,
    minimart: <><path d="M4 9h16l-2 11H6L4 9z" /><path d="M8 9a4 4 0 018 0" /><path d="M9 14h6M12 11v6" /></>,
    rooftop: <><path d="M5 21h14M7 21V10l5-5 5 5v11" /><path d="M9 14h6M12 10v4" /><circle cx="12" cy="7" r="1" /></>,
    snooker: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2" /><path d="M7 7l2.5 2.5M17 7l-2.5 2.5M7 17l2.5-2.5M17 17l-2.5-2.5" /></>,
    parking: <><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M9 17V7h4a3 3 0 010 6H9" /></>,
    car: <><path d="M5 17h14l-1.5-6h-11L5 17z" /><path d="M7 11l2-4h6l2 4M7 17v2M17 17v2" /><circle cx="7.5" cy="14" r="1" /><circle cx="16.5" cy="14" r="1" /></>,
    wifi: <><path d="M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0" /><circle cx="12" cy="19" r=".8" /></>,
    tv: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M8 22l4-3 4 3" /></>,
    bath: <><path d="M7 10V5a2 2 0 014 0" /><path d="M3 12h18v2a6 6 0 01-6 6H9a6 6 0 01-6-6v-2zM6 20v2M18 20v2" /></>,
    sound: <><rect x="3" y="7" width="12" height="10" rx="2" /><path d="M15 10l6-3v10l-6-3M6 10v4M9 10v4" /></>,
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.sparkles}
    </svg>
  )
}

function App() {
  const [isLoading, setIsLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [roomsList, setRoomsList] = useState(hotelData.rooms)
  const [dashboardMetrics, setDashboardMetrics] = useState({
    occupancy: '86%',
    revenue: '₦84.6m',
    newBookings: 142,
    pendingCheckIns: 18,
    reservations: reservations,
  })
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '', role: 'guest' })
  const [bookingForm, setBookingForm] = useState({
    guestName: '',
    email: '',
    phone: '',
    roomSlug: hotelData.rooms[0]?.slug || '',
    checkIn: dateAfterDays(1),
    checkOut: dateAfterDays(2),
    guests: '2',
  })
  const [laundryForm, setLaundryForm] = useState({
    guestName: '',
    roomNumber: '',
    serviceType: 'washDry',
  })
  const [authStatus, setAuthStatus] = useState('')
  const [bookingStatus, setBookingStatus] = useState('')
  const [bookingStatusIsError, setBookingStatusIsError] = useState(false)
  const [bookingSubmitting, setBookingSubmitting] = useState(false)
  const [laundryStatus, setLaundryStatus] = useState('')
  const [laundryStatusIsError, setLaundryStatusIsError] = useState(false)
  const [laundrySubmitting, setLaundrySubmitting] = useState(false)
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterStatus, setNewsletterStatus] = useState('')
  const [newsletterStatusIsError, setNewsletterStatusIsError] = useState(false)
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false)
  const [newsletterUnsubscribeStatus, setNewsletterUnsubscribeStatus] = useState('')
  const [newsletterUnsubscribeSubmitting, setNewsletterUnsubscribeSubmitting] = useState(false)
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('bh-user') || 'null')
    } catch {
      return null
    }
  })
  const [token, setToken] = useState(localStorage.getItem('bh-token') || '')
  const [chatInput, setChatInput] = useState('')
  const [chatMessages, setChatMessages] = useState([
    { sender: 'assistant', text: 'Hello! I’m the Da Vinci AI assistant. I can help with rooms, dining, check-in, facilities, events, and concierge requests.' },
  ])
  const isNewsletterUnsubscribePage = window.location.pathname === '/newsletter/unsubscribe'
  const unsubscribeToken = new URLSearchParams(window.location.search).get('token') || ''

  useEffect(() => {
    const preloaderTimer = window.setTimeout(() => {
      setIsLoading(false)
    }, 2000)

    return () => window.clearTimeout(preloaderTimer)
  }, [])

  useEffect(() => {
    if (window.location.pathname === '/newsletter/unsubscribe') return

    const paymentReference = new URLSearchParams(window.location.search).get('reference')
      || new URLSearchParams(window.location.search).get('trxref')
    const emailWarningReference = sessionStorage.getItem(RESERVATION_EMAIL_WARNING_KEY)
    const emailNotificationFailed = Boolean(
      paymentReference && emailWarningReference === paymentReference
    )


const refreshDashboard = () =>
  fetch(`${API_BASE_URL}/dashboard`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${localStorage.getItem('bh-token')}`,
      'Content-Type': 'application/json',
    },
  })
    .then((res) => {
      if (res.status === 401 || res.status === 403) {
        console.warn('Dashboard access denied. Please log in as an administrator.');
        return null;
      }

      return res.ok ? res.json() : null;
    })
    .then((data) => {
      if (data) {
        setDashboardMetrics((current) => ({
          ...current,
          ...data,
        }));
      }
    })
    .catch((error) => {
      console.error('Dashboard request failed:', error);
      setDashboardMetrics((current) => ({
        ...current,
        reservations,
      }));
    });


    if (paymentReference) {
      fetch(`${API_BASE_URL}/payments/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: paymentReference }),
      })
        .then(async (response) => {
          const data = await response.json()
          if (!response.ok) throw new Error(data.message || 'Payment could not be verified.')
          setBookingStatus(emailNotificationFailed
            ? 'Payment successful. Your reservation is confirmed, but the hotel could not be emailed. Please contact the hotel directly.'
            : 'Payment successful. Your booking is now marked as paid.')
          setBookingStatusIsError(emailNotificationFailed)
          if (emailNotificationFailed) {
            sessionStorage.removeItem(RESERVATION_EMAIL_WARNING_KEY)
          }
          window.history.replaceState({}, document.title, window.location.pathname)
        })
        .catch((error) => {
          const message = error instanceof Error ? error.message : 'Payment verification failed.'
          setBookingStatus(emailNotificationFailed
            ? `${message} The hotel could not be emailed about your reservation.`
            : message)
          setBookingStatusIsError(true)
          if (emailNotificationFailed) {
            sessionStorage.removeItem(RESERVATION_EMAIL_WARNING_KEY)
          }
          window.history.replaceState({}, document.title, window.location.pathname)
        })
        .finally(refreshDashboard)
    }

    fetch(`${API_BASE_URL}/rooms`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.rooms) && data.rooms.length) {
          setRoomsList(data.rooms)
        }
      })
      .catch(() => {
        setRoomsList(hotelData.rooms)
      })

    if (!paymentReference) refreshDashboard()
  }, [])

  const categories = ['All', ...new Set(roomsList.map((room) => room.category))]

  const filteredRooms = useMemo(() => {
    if (selectedCategory === 'All') return roomsList
    return roomsList.filter((room) => room.category === selectedCategory)
  }, [selectedCategory, roomsList])

  const selectedRoom = roomsList.find((room) => room.slug === bookingForm.roomSlug) || roomsList[0]
  const checkInTime = Date.parse(`${bookingForm.checkIn}T00:00:00.000Z`)
  const checkOutTime = Date.parse(`${bookingForm.checkOut}T00:00:00.000Z`)
  const stayNights = (checkOutTime - checkInTime) / 86400000
  const estimatedTotal = selectedRoom && stayNights > 0 ? Number(selectedRoom.price) * stayNights : 0

  const updateAuthField = (event) => {
    const { name, value } = event.target
    setAuthForm((current) => ({ ...current, [name]: value }))
  }

  const updateBookingField = (event) => {
    const { name, value } = event.target
    setBookingForm((current) => {
      const updated = { ...current, [name]: value }
      if (name === 'checkIn' && updated.checkOut <= value) {
        updated.checkOut = dateAfterDays(1, new Date(`${value}T00:00:00`))
      }
      if (name === 'roomSlug') {
        const room = roomsList.find((item) => item.slug === value)
        if (room) updated.guests = String(Math.min(Number(current.guests) || 1, Number(room.occupancy) || 1))
      }
      return updated
    })
  }

  const updateLaundryField = (event) => {
    const { name, value } = event.target
    setLaundryForm((current) => ({ ...current, [name]: value }))
  }

  const handleLaundrySubmit = async (event) => {
    event.preventDefault()
    setLaundryStatus('')
    setLaundryStatusIsError(false)
    setLaundrySubmitting(true)

    try {
      const response = await fetch(`${API_BASE_URL}/laundry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(laundryForm),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Laundry request could not be sent.')
      }

      setLaundryStatus(data.message)
      setLaundryForm({ guestName: '', roomNumber: '', serviceType: 'washDry' })
    } catch (error) {
      setLaundryStatus(error instanceof Error ? error.message : 'Laundry request could not be sent.')
      setLaundryStatusIsError(true)
    } finally {
      setLaundrySubmitting(false)
    }
  }

  const handleNewsletterSubmit = async (event) => {
    event.preventDefault()
    setNewsletterStatus('')
    setNewsletterStatusIsError(false)
    setNewsletterSubmitting(true)

    try {
      const response = await fetch(`${API_BASE_URL}/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Subscription could not be completed.')

      setNewsletterStatus(data.message)
      setNewsletterEmail('')
    } catch (error) {
      setNewsletterStatus(error instanceof Error ? error.message : 'Subscription could not be completed.')
      setNewsletterStatusIsError(true)
    } finally {
      setNewsletterSubmitting(false)
    }
  }

  const handleNewsletterUnsubscribe = async (event) => {
    event.preventDefault()
    setNewsletterUnsubscribeStatus('')
    setNewsletterUnsubscribeSubmitting(true)

    try {
      const response = await fetch(`${API_BASE_URL}/newsletter/unsubscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: unsubscribeToken }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unsubscribe could not be completed.')
      setNewsletterUnsubscribeStatus(data.message)
    } catch (error) {
      setNewsletterUnsubscribeStatus(error instanceof Error ? error.message : 'Unsubscribe could not be completed.')
    } finally {
      setNewsletterUnsubscribeSubmitting(false)
    }
  }

  const handleReserveRoom = (room) => {
    setBookingForm((current) => ({
      ...current,
      guestName: current.guestName || user?.name || '',
      email: current.email || user?.email || '',
      roomSlug: room.slug,
      guests: String(Math.min(Number(current.guests) || 1, Number(room.occupancy) || 1)),
    }))
    setBookingStatus(`Selected ${room.title}. Add your contact details and stay dates to request this room.`)
    setBookingStatusIsError(false)
    document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleAuthSubmit = async (event) => {
    event.preventDefault()
    setAuthStatus('')

    try {
      const endpoint = authMode === 'signup' ? '/auth/signup' : '/auth/login'
      const payload = authMode === 'signup'
        ? { name: authForm.name, email: authForm.email, password: authForm.password, role: authForm.role }
        : { email: authForm.email, password: authForm.password }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Authentication failed.')
      }

      localStorage.setItem('bh-token', data.token)
      localStorage.setItem('bh-user', JSON.stringify(data.user))
      setToken(data.token)
      setUser(data.user)
      setAuthStatus(`${authMode === 'signup' ? 'Account created' : 'Welcome back'} successfully.`)
      setAuthForm({ name: '', email: '', password: '', role: 'guest' })
    } catch (error) {
      setAuthStatus(error.message)
    }
  }

  const handleBookingSubmit = async (event) => {
    event.preventDefault()
    setBookingStatus('')
    setBookingStatusIsError(false)
    sessionStorage.removeItem(RESERVATION_EMAIL_WARNING_KEY)

    if (bookingForm.checkIn < todayDate || bookingForm.checkOut <= bookingForm.checkIn) {
      setBookingStatus('Choose a valid check-in date and a later check-out date.')
      setBookingStatusIsError(true)
      return
    }

    if (!bookingForm.guestName.trim() || !bookingForm.email.trim() || !bookingForm.phone.trim() || !bookingForm.roomSlug) {
      setBookingStatus('Please provide your name, email, phone number, and selected room.')
      setBookingStatusIsError(true)
      return
    }

    setBookingSubmitting(true)
    let bookingEmailFailed = false
    try {
      const payload = {
        guestName: bookingForm.guestName.trim(),
        email: bookingForm.email.trim(),
        phone: bookingForm.phone.trim(),
        roomSlug: bookingForm.roomSlug,
        checkIn: bookingForm.checkIn,
        checkOut: bookingForm.checkOut,
        guests: Number(bookingForm.guests) || 2,
      }

      const response = await fetch(`${API_BASE_URL}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await response.json()
      const savedBooking = data.booking

      if (savedBooking) {
        const roomTitle = roomsList.find((room) => room.slug === savedBooking.roomSlug)?.title || savedBooking.roomSlug
        setDashboardMetrics((current) => ({
          ...current,
          reservations: [
            {
              guest: savedBooking.guestName,
              room: roomTitle,
              status: savedBooking.status,
              amount: formatNaira(savedBooking.total),
            },
            ...current.reservations,
          ].slice(0, 5),
        }))
        setBookingForm((current) => ({
          ...current,
          guestName: '',
          email: '',
          phone: '',
        }))
      }

      bookingEmailFailed = Boolean(data.bookingSaved)
      if (bookingEmailFailed) {
        setBookingStatus(data.message)
        setBookingStatusIsError(true)
        if (!savedBooking || Number(savedBooking.total) <= 0) return
      }

      if (!response.ok && !bookingEmailFailed) {
        throw new Error(data.message || 'Booking failed.')
      }

      if (savedBooking && Number(savedBooking.total) > 0) {
        const paymentResponse = await fetch(`${API_BASE_URL}/payments/initialize`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: savedBooking.email,
            amount: Number(savedBooking.total),
            bookingId: savedBooking._id || savedBooking.id,
            metadata: {
              guest_name: savedBooking.guestName,
              room_slug: savedBooking.roomSlug,
              check_in: savedBooking.checkIn,
              check_out: savedBooking.checkOut,
              guests: savedBooking.guests,
            },
          }),
        })
        const paymentData = await paymentResponse.json()
        if (!paymentResponse.ok) {
          throw new Error(paymentData.message || 'Paystack payment could not be initialized.')
        }

        const authorizationUrl = paymentData.data?.authorizationUrl
          || paymentData.data?.paymentUrl
          || paymentData.data?.authorization_url
        if (!authorizationUrl) {
          throw new Error('Paystack did not return a secure checkout URL.')
        }

        const paymentReference = paymentData.data?.reference || paymentData.data?.id
        if (bookingEmailFailed && paymentReference) {
          sessionStorage.setItem(RESERVATION_EMAIL_WARNING_KEY, paymentReference)
        }
        window.location.assign(authorizationUrl)
        return
      }

      if (bookingEmailFailed) return

      setBookingStatus(`Reservation request successfully sent to ${data.hotelEmail}.`)
      setBookingStatusIsError(false)
    } catch (error) {
      const message = error instanceof TypeError && error.message === 'Failed to fetch'
        ? 'Cannot reach the reservation server. Ensure the backend is running and its API URL and CORS settings match this site.'
        : error instanceof Error ? error.message : 'Booking failed. Please try again.'
      setBookingStatus(bookingEmailFailed
        ? `${message} The hotel could not be emailed about your reservation.`
        : message)
      setBookingStatusIsError(true)
      if (bookingEmailFailed) {
        sessionStorage.removeItem(RESERVATION_EMAIL_WARNING_KEY)
      }
    } finally {
      setBookingSubmitting(false)
    }
  }

  const getLocalAssistantReply = (incomingMessage) => {
    const question = incomingMessage.toLowerCase()

    if (/\b(contact|email|whatsapp|call|text|phone|mobile|reach|speak|talk|human|staff|person|reception|manager|complaint|feedback|help)\b/.test(question)) {
      return {
        text: 'Of course. The hotel team can help with your request. Choose email, WhatsApp, call, or text below.',
        contactSupport: true,
      }
    }
    if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(question)) {
      return { text: 'Hello! Welcome to Villa Da Vinci Hotels. I can help with rooms, dining, check-in, amenities, laundry, transport, and events.' }
    }
    if (question.includes('check-in') || question.includes('check in')) {
      return { text: 'Check-in begins at 2:00 PM. Early arrival may be available when a room is ready.' }
    }
    if (question.includes('check-out') || question.includes('check out')) {
      return { text: 'Check-out is at 12:00 PM. Late check-out may be available on request.' }
    }
    if (question.includes('price') || question.includes('rate') || question.includes('cost')) {
      const prices = roomsList.map((room) => Number(room.price)).filter((price) => Number.isFinite(price) && price > 0)
      const lowestPrice = prices.length ? Math.min(...prices) : 0
      return { text: lowestPrice
        ? `Room rates start from ${formatNaira(lowestPrice)} per night. Exact rates depend on the room and dates selected.`
        : 'Room rates depend on the room and dates selected. Contact the hotel team for current pricing.',
      contactSupport: !lowestPrice }
    }
    if (question.includes('available') || question.includes('availability')) {
      return {
        text: 'Availability changes with your dates. Please check the room options on the website, or contact the hotel team for a live availability check.',
        contactSupport: true,
      }
    }
    if (question.includes('room') || question.includes('stay') || question.includes('book') || question.includes('reserve')) {
      return { text: `Browse our room options and select Reserve to start a booking. We offer ${roomsList.map((room) => room.title).join(', ')}.` }
    }
    if (question.includes('breakfast') || question.includes('dining') || question.includes('restaurant') || question.includes('food')) {
      return { text: 'The Ember Room serves breakfast, lunch, dinner, and private dining. The Sky Bar offers cocktails, wine, and a relaxed evening lounge.' }
    }
    if (question.includes('bar') || question.includes('cocktail') || question.includes('drink')) {
      return { text: 'The Sky Bar is our relaxed spot for cocktails, wine tasting, and late-night conversation. Contact the hotel for current menus or table arrangements.', contactSupport: question.includes('menu') || question.includes('table') }
    }
    if (question.includes('pool') || question.includes('swim')) {
      return { text: 'Villa Chill Poolside offers a peaceful place to unwind by the water. Pool hours are 7:00 AM to 10:00 PM.' }
    }
    if (question.includes('gym') || question.includes('fitness') || question.includes('workout')) {
      return { text: 'The Da Vinci Fitness Studio offers a welcoming space for strength, cardio, and mindful movement.' }
    }
    if (question.includes('spa') || question.includes('wellness')) {
      return { text: 'Our spa and wellness facilities offer relaxing treatments and restorative experiences. Contact the hotel team for current services and availability.', contactSupport: true }
    }
    if (question.includes('laundry') || question.includes('pressing') || question.includes('dry cleaning')) {
      return { text: `Laundry service includes wash and dry, folding, pressing, and dry cleaning. Express turnaround is ${hotelData.laundry.turnaround.toLowerCase()}. It is priced ${hotelData.laundry.price.toLowerCase()}.` }
    }
    if (question.includes('airport') || question.includes('transport') || question.includes('pickup')) {
      return { text: 'Private and shared airport transfers can be arranged through our concierge. Contact the hotel to coordinate your arrival.', contactSupport: true }
    }
    if (question.includes('payment') || question.includes('paystack') || question.includes('transfer')) {
      return { text: 'Payments are completed through the secure Paystack checkout. Available payment methods and transfer instructions appear there during checkout.' }
    }
    if (question.includes('cancel') || question.includes('modify') || question.includes('change reservation')) {
      return { text: 'Reservation changes and cancellations depend on the rate selected. Please contact the hotel team with your booking details for assistance.', contactSupport: true }
    }
    if (question.includes('event') || question.includes('wedding') || question.includes('meeting') || question.includes('conference')) {
      return { text: 'We host weddings, corporate meetings, private galas, and conferences. Our team can help tailor a package to your event.', contactSupport: true }
    }
    if (question.includes('wifi') || question.includes('wi-fi') || question.includes('internet')) {
      return { text: 'Complimentary high-speed Wi-Fi is available in guest rooms and public areas.' }
    }
    if (question.includes('family') || question.includes('children') || question.includes('kids')) {
      return { text: 'Family rooms and suites are available with flexible bedding and child-friendly amenities.' }
    }
    if (question.includes('location') || question.includes('address') || question.includes('directions')) {
      return { text: `Villa Da Vinci Hotels is located at ${HOTEL_ADDRESS}. Contact the hotel if you need help planning your route.`, contactSupport: true }
    }
    if (question.includes('parking')) {
      return { text: 'Secure, ample parking is available for hotel guests.' }
    }
    if (question.includes('hours') || question.includes('open')) {
      return { text: 'The front desk is open 24/7, and the pool is open from 7:00 AM to 10:00 PM. Contact the hotel for current restaurant hours.', contactSupport: true }
    }
    if (question.includes('thank')) {
      return { text: 'You’re welcome! We look forward to making your Villa Da Vinci stay memorable.' }
    }

    return {
      text: 'I don’t have confirmed information for that request, but the hotel team can assist you directly. Choose a contact option below.',
      contactSupport: true,
    }
  }

  const handleChatSubmit = async (event) => {
    event.preventDefault()
    const message = chatInput.trim()

    if (!message) return

    setChatMessages((current) => [...current, { sender: 'user', text: message }])
    setChatInput('')

    try {
      const response = await fetch(`${API_BASE_URL}/chat/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'The assistant could not respond.')
      setChatMessages((current) => [...current, {
        sender: 'assistant',
        text: data.reply || 'I can help with your stay.',
        contactSupport: data.contactSupport === true,
      }])
    } catch {
      const fallback = getLocalAssistantReply(message)
      setChatMessages((current) => [...current, { sender: 'assistant', ...fallback }])
    }
  }

  if (isLoading) {
    return (
      <div className="preloader" role="status" aria-live="polite" aria-label="Loading Villa Da Vinci Hotels">
        <img src={hotelLogo} alt="Villa Da Vinci Hotels logo" />
        <span>Loading...</span>
      </div>
    )
  }

  if (isNewsletterUnsubscribePage) {
    return (
      <main className="newsletter-unsubscribe-page">
        <section className="newsletter-unsubscribe-card">
          <p className="eyebrow small">Villa Da Vinci Hotels</p>
          <h1>Manage daily travel updates</h1>
          <p>Confirm below if you want to stop receiving travel updates and hotel rates by email.</p>
          <form onSubmit={handleNewsletterUnsubscribe}>
            <button type="submit" className="primary-button" disabled={!unsubscribeToken || newsletterUnsubscribeSubmitting}>
              {newsletterUnsubscribeSubmitting ? 'Unsubscribing…' : 'Unsubscribe'}
            </button>
            <p className="newsletter-status" role="status" aria-live="polite">
              {newsletterUnsubscribeStatus || (!unsubscribeToken ? 'This unsubscribe link is missing its token.' : '')}
            </p>
          </form>
        </section>
      </main>
    )
  }

  return (
    <div className="site-shell">
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-mark">
            <img src={hotelLogo} alt={`${hotelData.hotelName} logo`} />
          </div>
          <div>
            <p className="brand-name">{hotelData.hotelName}</p>
            <span className="brand-tag">Luxury hospitality</span>
            <a className="brand-tag hotel-phone" href={`tel:${HOTEL_PHONE}`}>
              {HOTEL_PHONE}
            </a>
            <a className="brand-tag hotel-email" href={`mailto:${HOTEL_EMAIL}`}>
              {HOTEL_EMAIL}
            </a>
            <address className="brand-tag hotel-address">{HOTEL_ADDRESS}</address>
          </div>
        </div>

        <nav className="main-nav" aria-label="Primary navigation">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#rooms">Rooms</a>
          <a href="#dining">Dining</a>
          <a href="#laundry">Laundry</a>
          <a href="#sports">Recreation</a>
          <a href="#dashboard">Admin</a>
        </nav>

        <a className="primary-button small" href="#rooms">Book now</a>
      </header>

      <main>
        <section id="home" className="hero-section">
          <div className="hero-content">
            <div>
              <p className="eyebrow">An Italian villa retreat</p>
              <h1>{hotelData.hotelName}</h1>
              <p className="hero-copy">{hotelData.tagline}</p>
              <div className="hero-actions">
                <a className="primary-button" href="#rooms">Book a stay</a>
                <a className="secondary-button" href="#about">Discover the villa</a>
              </div>
            </div>

            <form className="search-card" onSubmit={(event) => event.preventDefault()}>
              <div className="search-header">
                <div>
                  <p className="eyebrow small">Find your perfect stay</p>
                  <h3>Room availability</h3>
                </div>
                <div className="icon-chip">📅</div>
              </div>

              <div className="search-grid">
                <label>
                  <span>Check-in</span>
                  <input type="date" name="checkIn" min={todayDate} value={bookingForm.checkIn} onChange={updateBookingField} />
                </label>
                <label>
                  <span>Check-out</span>
                  <input type="date" name="checkOut" min={dateAfterDays(1, new Date(`${bookingForm.checkIn}T00:00:00`))} value={bookingForm.checkOut} onChange={updateBookingField} />
                </label>
                <label>
                  <span>Adults</span>
                  <select name="guests" value={bookingForm.guests} onChange={updateBookingField}>
                    {Array.from({ length: Number(selectedRoom?.occupancy) || 4 }, (_, index) => index + 1).map((count) => (
                      <option key={count} value={count}>{count}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Room</span>
                  <select name="roomSlug" value={bookingForm.roomSlug} onChange={updateBookingField}>
                    {roomsList.map((room) => (
                      <option key={room.slug} value={room.slug}>{room.title}</option>
                    ))}
                  </select>
                </label>
              </div>
              <a className="primary-button full" href="#booking">Check availability</a>
            </form>
          </div>
        </section>

        <section className="stats-bar">
          {[
            { label: 'Guest satisfaction', value: '98%' },
            { label: 'Rooms & Suites', value: '30+' },
            { label: 'Private events hosted', value: '1200+' },
            { label: 'Avg. response time', value: '< 4 min' },
          ].map((item) => (
            <div key={item.label} className="stat-card">
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </div>
          ))}
        </section>

        <section className="section-shell">
          <div className="section-heading">
            <p className="eyebrow">Signature experiences</p>
            <h2>Everything your stay deserves</h2>
          </div>
          <div className="experience-carousel" aria-label="Signature experiences">
            {[0, 3, 6].map((startIndex, rowIndex) => {
              const rowFacilities = hotelData.facilities.slice(startIndex, startIndex + 3)

              return (
                <div className={`experience-row experience-row-${rowIndex + 1}`} key={`experience-row-${rowIndex}`}>
                  <div className="experience-track">
                    {[...rowFacilities, ...rowFacilities].map((facility, index) => {
                      const Icon = facilityIconMap[facility.icon] || Sparkles

                      return (
                        <article
                          key={`${facility.title}-${index}`}
                          className="feature-card"
                          aria-hidden={index >= rowFacilities.length}
                        >
                          <div className="feature-icon">
                            <Icon size={26} strokeWidth={1.75} aria-hidden="true" />
                          </div>
                          <h3>{facility.title}</h3>
                          <p>{facility.description}</p>
                        </article>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section id="rooms" className="section-shell alt-bg">
          <div className="section-heading inline-heading">
            <div>
              <p className="eyebrow">Featured stays</p>
              <h2>Rooms designed for comfort</h2>
            </div>
            <a className="text-link" href="#rooms">View all rooms <span className="inline-arrow">→</span></a>
          </div>

          <div className="filters-bar">
            <span>Filter by:</span>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={selectedCategory === category ? 'active' : ''}
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="rooms-grid cards-grid">
            {filteredRooms.map((room) => (
              <article key={room.slug} className="room-card">
                <img
                  src={getRoomImage(room)}
                  alt={room.title}
                />
                <div className="room-card-body">
                  <div className="room-card-header">
                    <h3>{room.category} — Room {room.roomNumber}</h3>
                    <span className="status-badge">{room.status}</span>
                  </div>
                  <div className="meta-row">
                    <span>🛏 {room.bed}</span>
                    <span>👥 {room.occupancy} guests</span>
                  </div>
                  <p>{room.description}</p>
                  {room.feature && (
                    <div className="meta-row room-feature">
                      <span><ModernIcon name="sparkles" size={15} /> {room.feature}</span>
                    </div>
                  )}
                  <div className="meta-row amenities-row">
                    <span><ModernIcon name="wifi" size={15} /> Wi‑Fi</span>
                    <span><ModernIcon name="tv" size={15} /> TV</span>
                    <span><ModernIcon name="bath" size={15} /> Bath</span>
                    <span><ModernIcon name="sound" size={15} /> In-Room sound system</span>
                  </div>
                  <div className="card-footer">
                    <strong>{room.priceLabel || formatNaira(room.price)}<small>/night</small></strong>
                    <button type="button" className="secondary-button" onClick={() => handleReserveRoom(room)}>Reserve</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="about" className="section-shell">
          <div className="story-grid">
            <div>
              <p className="eyebrow small">Our story</p>
              <h2>Where hospitality meets quiet luxury</h2>
              <p>Founded in 2026, Villa Da Vinci hotels pairs the grace of an Italian villa with contemporary comfort. From the lobby to the suites, rooftop bar, gym, cuisines and other exciting features, every guest experience is shaped by warm hospitality, thoughtful details, and a deep respect for local culture.</p>
              <p>We believe Comfort should feel both effortless and memorable. That is why our teams curate personalized stays, beautifully designed spaces, and elevated experiences that honor each guest’s moment.</p>
            </div>
            <div className="story-card">
              <img src={receptionImage} alt="Hotel reception" />
            </div>
          </div>

          <div className="values-grid">
            <article>
              <span className="values-icon">✓</span>
              <h3>Mission</h3>
              <p>To create memorable and restorative stays through thoughtful service and a refined guest experience.</p>
            </article>
            <article>
              <span className="values-icon">▣</span>
              <h3>Vision</h3>
              <p>To be the leading destination for modern luxury hospitality, balancing elegance, comfort, and innovation.</p>
            </article>
            <article>
              <span className="values-icon">✦</span>
              <h3>Values</h3>
              <p>Warmth, integrity, detail, sustainability, and meaningful guest care across every touchpoint.</p>
            </article>
          </div>
        </section>

        <section className="section-shell">
          <div className="section-heading">
            <p className="eyebrow">Curated offers</p>
            <h2>Perfect for a memorable escape</h2>
          </div>
          <div className="offers-grid">
            {hotelData.offers.map((offer) => (
              <article key={offer.title} className="offer-card">
                <span className="offer-tag">Limited time</span>
                <h3>{offer.title}</h3>
                <p className="offer-subtitle">{offer.subtitle}</p>
                <strong>{offer.price}</strong>
                <p>{offer.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="dining" className="section-shell">
          <div className="section-heading">
            <p className="eyebrow">Dining & lounges</p>
            <h2>Celebrate each moment around the table</h2>
          </div>

          <div className="split-grid">
            <article className="info-panel">
              <h2>{hotelData.dining.restaurant.title}</h2>
              <p>{hotelData.dining.restaurant.description}</p>
              <ul>
                {hotelData.dining.restaurant.services.map((service) => <li key={service}>{service}</li>)}
              </ul>
            </article>
            <article className="image-panel">
              <img src={restaurantImage} alt="The Ember Room" />
            </article>
          </div>

          <div className="split-grid reverse">
            <article className="image-panel">
              <img src={barImage} alt="The Atlas Bar" />
            </article>
            <article className="info-panel">
              <h2>{hotelData.dining.indoorBar.title}</h2>
              <p>{hotelData.dining.indoorBar.description}</p>
              <ul>
                {hotelData.dining.indoorBar.services.map((service) => <li key={service}>{service}</li>)}
              </ul>
            </article>
          </div>
        </section>

        <section id="laundry" className="section-shell">
          <div className="section-heading">
            <p className="eyebrow">Laundry & care</p>
            <h2>Fresh essentials, always within reach</h2>
          </div>
          <div className="laundry-layout">
            <div className="info-panel">
              <h2>{hotelData.laundry.title}</h2>
              <p>{hotelData.laundry.description}</p>
              <ul>
                {hotelData.laundry.services.map((service) => <li key={service}>{service}</li>)}
              </ul>
              <div className="pill-group">
                <span>⏱ {hotelData.laundry.turnaround}</span>
                <span>💵 {hotelData.laundry.price}</span>
              </div>
            </div>
            <form className="service-form" onSubmit={handleLaundrySubmit}>
              <h3>Request laundry service</h3>
              <label>
                <span>Guest name</span>
                <input
                  type="text"
                  name="guestName"
                  value={laundryForm.guestName}
                  onChange={updateLaundryField}
                  placeholder="Enter guest name"
                  maxLength="120"
                  required
                />
              </label>
              <label>
                <span>Room number</span>
                <input
                  type="text"
                  name="roomNumber"
                  value={laundryForm.roomNumber}
                  onChange={updateLaundryField}
                  placeholder="Room number"
                  maxLength="20"
                  required
                />
              </label>
              <label>
                <span>Service type</span>
                <select name="serviceType" value={laundryForm.serviceType} onChange={updateLaundryField}>
                  <option value="washDry">Wash & dry</option>
                  <option value="pressing">Pressing</option>
                  <option value="dryCleaning">Dry cleaning</option>
                </select>
              </label>
              {laundryStatus && (
                <p className={`status-message${laundryStatusIsError ? ' error' : ''}`} role="status" aria-live="polite">
                  {laundryStatus}
                </p>
              )}
              <button type="submit" className="primary-button full" disabled={laundrySubmitting}>
                {laundrySubmitting ? 'Sending request…' : 'Submit request'}
              </button>
            </form>
          </div>
        </section>

        <section id="sports" className="section-shell alt-bg">
          <div className="section-heading">
            <p className="eyebrow">Sports & recreation</p>
            <h2>Move, recharge, and reconnect</h2>
          </div>
          <div className="recreation-cards">
            {hotelData.sports.map((sport) => (
              <article key={sport.name} className="recreation-card">
                <img
                  className="recreation-card-image"
                  src={sport.image === 'poolside' ? poolsideImage : gymImage}
                  alt={sport.image === 'poolside' ? 'Villa Chill Poolside lounge' : 'Hotel gym'}
                />
                <div className="recreation-card-copy">
                  <p className="eyebrow">{sport.eyebrow}</p>
                  <h3>{sport.name}</h3>
                  <p>{sport.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="section-shell alt-bg">
          <div className="section-heading">
            <p className="eyebrow">Guest sentiment</p>
            <h2>Why guests return</h2>
          </div>
          <div className="testimonial-carousel" aria-label="Guest testimonials">
            <div className="testimonial-track">
              {[...hotelData.testimonials, ...hotelData.testimonials].map((item, index) => (
                <article key={`${item.name}-${index}`} className="testimonial-card" aria-hidden={index >= hotelData.testimonials.length}>
                  <div className="stars" aria-label={`${item.rating} out of 5 stars`}>
                    {[...Array(5)].map((_, idx) => (
                      <span key={idx} className={idx < Math.round(item.rating) ? 'star-filled' : 'star-empty'} aria-hidden="true">★</span>
                    ))}
                    <strong className="rating-value">{item.rating.toFixed(1)}</strong>
                  </div>
                  <p>“{item.quote}”</p>
                  <div className="author-meta">
                    <strong>{item.name}</strong>
                    <span>{item.role}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section-shell">
          <div className="section-heading">
            <p className="eyebrow">A world of color</p>
            <h2>Capture the ambiance</h2>
          </div>
          <div className="gallery-grid">
            {ambianceGalleryImages.map((image) => (
              <div key={image.src} className="gallery-item">
                <img src={image.src} alt={image.alt} />
              </div>
            ))}
          </div>
        </section>

        <section id="dashboard" className="section-shell dashboard-shell">
          <div className="section-heading">
            <p className="eyebrow">Operations dashboard</p>
            <h2>Hotel performance overview</h2>
          </div>

          <div className="dashboard-grid">
            {[
              { label: 'Occupancy', value: dashboardMetrics.occupancy, change: '+4.2%' },
              { label: 'Revenue', value: dashboardMetrics.revenue, change: '+11.8%' },
              { label: 'New bookings', value: dashboardMetrics.newBookings, change: '+18%' },
              { label: 'Pending check-ins', value: dashboardMetrics.pendingCheckIns, change: '-6%' },
            ].map((stat) => (
              <article key={stat.label} className="dashboard-stat">
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
                <small>{stat.change}</small>
              </article>
            ))}
          </div>

          <div className="admin-panel">
            <div className="section-heading inline-heading">
              <div>
                <p className="eyebrow">Live reservations</p>
                <h2>Recent bookings</h2>
              </div>
            </div>

            <table className="reservation-table">
              <thead>
                <tr>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Status</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {dashboardMetrics.reservations.map((item, index) => (
                  <tr key={`${item.guest}-${item.room}-${index}`}>
                    <td>{item.guest}</td>
                    <td>{item.room}</td>
                    <td><span className="status-pill">{item.status}</span></td>
                    <td>{item.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="section-shell alt-bg faq-shell">
          <div className="section-heading">
            <p className="eyebrow">Helpful answers</p>
            <h2>Frequently asked questions</h2>
          </div>
          <div className="faq-list">
            {hotelData.faqs.map((faq) => (
              <div key={faq.question} className="faq-item">
                <h3>{faq.question}</h3>
                <p>{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="booking" className="booking-layout">
          <form className="booking-panel" onSubmit={handleBookingSubmit}>
            <div className="section-heading inline-heading">
              <div>
                <p className="eyebrow">Reserve</p>
                <h2>Request your stay</h2>
              </div>
            </div>
            <label>
              <span>Guest name</span>
              <input type="text" name="guestName" value={bookingForm.guestName} onChange={updateBookingField} placeholder="Enter guest name" autoComplete="name" maxLength="120" required />
            </label>
            <label>
              <span>Email</span>
              <input type="email" name="email" value={bookingForm.email} onChange={updateBookingField} placeholder="name@example.com" autoComplete="email" required />
            </label>
            <label>
              <span>Phone number</span>
              <input type="tel" name="phone" value={bookingForm.phone} onChange={updateBookingField} placeholder="+234 800 000 0000" autoComplete="tel" minLength="7" maxLength="25" required />
            </label>
            <div className="search-grid">
              <label>
                <span>Check-in</span>
                <input type="date" name="checkIn" min={todayDate} value={bookingForm.checkIn} onChange={updateBookingField} required />
              </label>
              <label>
                <span>Check-out</span>
                <input type="date" name="checkOut" min={dateAfterDays(1, new Date(`${bookingForm.checkIn}T00:00:00`))} value={bookingForm.checkOut} onChange={updateBookingField} required />
              </label>
            </div>
            <div className="search-grid">
              <label>
                <span>Guests</span>
                <select name="guests" value={bookingForm.guests} onChange={updateBookingField}>
                  {Array.from({ length: Number(selectedRoom?.occupancy) || 4 }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>{count}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Room</span>
                <select name="roomSlug" value={bookingForm.roomSlug} onChange={updateBookingField}>
                  {roomsList.map((room) => (
                    <option key={room.slug} value={room.slug}>{room.title}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="booking-total">
              <span>Estimated total</span>
              <strong>{formatNaira(estimatedTotal)}</strong>
            </div>
            {bookingStatus && (
              <p className={`status-message${bookingStatusIsError ? ' error' : ''}`} role="status" aria-live="polite">
                {bookingStatus}
              </p>
            )}
            <button type="submit" className="primary-button full" disabled={bookingSubmitting}>
              {bookingSubmitting ? 'Opening secure payment…' : 'Pay and reserve'}
            </button>
          </form>

          <div className="auth-panel">
            <div className="section-heading inline-heading">
              <div>
                <p className="eyebrow">Member access</p>
                <h2>{authMode === 'signup' ? 'Create account' : 'Guest login'}</h2>
              </div>
            </div>

            <div className="auth-switch">
              <button type="button" className={authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')}>Login</button>
              <button type="button" className={authMode === 'signup' ? 'active' : ''} onClick={() => setAuthMode('signup')}>Sign up</button>
            </div>

            <form onSubmit={handleAuthSubmit} className="auth-form">
              {authMode === 'signup' && (
                <label>
                  <span>Name</span>
                  <input type="text" name="name" value={authForm.name} onChange={updateAuthField} placeholder="Full name" />
                </label>
              )}
              <label>
                <span>Email</span>
                <input type="email" name="email" value={authForm.email} onChange={updateAuthField} placeholder="Email address" />
              </label>
              <label>
                <span>Password</span>
                <input type="password" name="password" value={authForm.password} onChange={updateAuthField} placeholder="Password" />
              </label>
              {authStatus && <p className="status-message">{authStatus}</p>}
              <button type="submit" className="primary-button full">{authMode === 'signup' ? 'Create account' : 'Login'}</button>
            </form>

            {user && (
              <div className="user-badge">
                <span>Signed in as</span>
                <strong>{user.name || user.email}</strong>
              </div>
            )}
          </div>

          <div className="chat-panel">
            <div className="section-heading inline-heading">
              <div>
                <p className="eyebrow">Concierge</p>
                <h2>Da Vinci AI assistant</h2>
              </div>
            </div>

            <div className="chat-box">
              {chatMessages.map((msg, index) => (
                <div key={`${msg.sender}-${index}`} className={`chat-bubble ${msg.sender}`}>
                  {msg.text}
                  {msg.sender === 'assistant' && msg.contactSupport && (
                    <div className="chat-contact-actions" aria-label="Contact Villa Da Vinci Hotels">
                      <a href={`mailto:${HOTEL_EMAIL}`}>Email</a>
                      <a href={HOTEL_WHATSAPP_URL} target="_blank" rel="noreferrer">WhatsApp</a>
                      <a href={`tel:${HOTEL_PHONE}`}>Call</a>
                      <a href={`sms:${HOTEL_PHONE}`}>Text</a>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={handleChatSubmit} className="chat-form">
              <input type="text" value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder="Ask about rooms, dining, or events" />
              <button type="submit" className="primary-button">Send</button>
            </form>
          </div>
        </section>

        <section className="newsletter-strip">
          <div>
            <p className="eyebrow small">Stay inspired</p>
            <h3>Get exclusive rates and travel updates</h3>
          </div>
          <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
            <input
              type="email"
              placeholder="Email address"
              autoComplete="email"
              value={newsletterEmail}
              onChange={(event) => setNewsletterEmail(event.target.value)}
              required
              maxLength={254}
              aria-label="Email address for daily travel updates"
            />
            <button type="submit" className="primary-button" disabled={newsletterSubmitting}>
              {newsletterSubmitting ? 'Subscribing…' : 'Subscribe'}
            </button>
            <p className="newsletter-consent">Subscribe to daily travel updates and hotel rates from Villa Da Vinci Hotels. Unsubscribe anytime.</p>
            <p className={`newsletter-status${newsletterStatusIsError ? ' error' : ''}`} role="status" aria-live="polite">
              {newsletterStatus}
            </p>
          </form>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-grid">
          <div>
            <p className="footer-brand">{hotelData.hotelName}</p>
            <p className="muted">Refined hospitality for memorable stays, events, wellness, and effortless travel.</p>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              <li><a href="#rooms">Accommodation</a></li>
              <li><a href="#dining">Restaurants</a></li>
              <li><a href="#sports">Recreation</a></li>
            </ul>
          </div>
          <div>
            <h4>Contact</h4>
            <ul>
              <li>{HOTEL_ADDRESS}</li>
              <li><a href={`mailto:${HOTEL_EMAIL}`}>{HOTEL_EMAIL}</a></li>
              <li><a href={`tel:${HOTEL_PHONE}`}>{HOTEL_PHONE}</a></li>
            </ul>
          </div>
          <div>
            <h4>Hours</h4>
            <ul>
              <li>Front desk: 24/7</li>
              <li>Pool deck: 7:00 AM - 10:00 PM</li>
              <li>Dining: 6:30 AM - 11:00 PM</li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
