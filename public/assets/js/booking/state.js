/**
 * Grace Touch Massage - Booking State Management Store
 * Reactive in-memory state with localStorage persistence across step navigation
 */

export const bookingState = {
  currentStep: 1,
  config: null,

  data: {
    package: {
      id: 'single',
      title: 'Single Harmony',
      price: 1500,
      durationMinutes: 60,
      prepaymentAmount: 450,
      remainingBalance: 1050
    },
    clients: [
      { fullName: '', age: '' }
    ],
    contact: {
      phone: '',
      normalizedPhone: '',
      email: '',
      specialNotes: ''
    },
    dateTime: {
      date: '',
      time: '',
      slotIso: ''
    },
    location: {
      formattedAddress: '',
      latitude: 9.0108,
      longitude: 38.7613,
      subcity: 'Bole',
      building: '',
      landmark: '',
      floor: '',
      isWithinServiceArea: true,
      distanceKm: 0
    },
    payment: {
      method: 'telebirr',
      referenceNumber: '',
      receiptFile: null,
      receiptFileName: ''
    },
    consent: {
      agreedTerms: false,
      consentedData: false,
      confirmedPolicy: false
    }
  },

  listeners: [],

  subscribe(fn) {
    this.listeners.push(fn);
  },

  notify() {
    this.listeners.forEach((fn) => fn(this.data));
  },

  setPackage(pkg) {
    const prepayPercent = this.config?.policy?.prepaymentPercentage || 0.30;
    const prepayment = Math.round(pkg.price * prepayPercent * 100) / 100;
    const balance = Math.round((pkg.price - prepayment) * 100) / 100;

    this.data.package = {
      id: pkg.id,
      title: pkg.title,
      price: pkg.price,
      durationMinutes: pkg.durationMinutes,
      prepaymentAmount: prepayment,
      remainingBalance: balance
    };

    // Dynamically adjust clients list if Couple vs Single
    if (pkg.id === 'couple') {
      if (this.data.clients.length < 2) {
        this.data.clients.push({ fullName: '', age: '' });
      }
    } else {
      this.data.clients = [this.data.clients[0] || { fullName: '', age: '' }];
    }

    this.notify();
  },

  setClients(clients) {
    this.data.clients = clients;
    this.notify();
  },

  setContact(contact) {
    this.data.contact = { ...this.data.contact, ...contact };
    this.notify();
  },

  setDateTime(date, time) {
    this.data.dateTime.date = date;
    this.data.dateTime.time = time;
    this.data.dateTime.slotIso = `${date}T${time}:00+03:00`;
    this.notify();
  },

  setLocation(loc) {
    this.data.location = { ...this.data.location, ...loc };
    this.notify();
  },

  setPayment(payment) {
    this.data.payment = { ...this.data.payment, ...payment };
    this.notify();
  },

  setConsent(consent) {
    this.data.consent = { ...this.data.consent, ...consent };
    this.notify();
  }
};
