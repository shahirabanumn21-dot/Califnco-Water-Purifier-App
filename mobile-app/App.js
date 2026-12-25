
import * as WebBrowser from 'expo-web-browser';
import React, { useState, useEffect, useRef } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Alert,
  Image
} from 'react-native';

import { auth, db } from './firebase';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';

import {
  doc,
  setDoc,
  serverTimestamp,
  collection,
  getDocs,
  getDoc,
  addDoc,
  query,
  where
} from 'firebase/firestore';

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';

import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';


const categories = [
  { icon: '💧', name: 'Purifiers' },
  { icon: '🚰', name: 'Dispensers' },
  { icon: '⚙️', name: 'Pumps' },
  { icon: '🔧', name: 'Filters' },
  { icon: '🛠️', name: 'Spare Parts' },
];

const productImages = {
  'Kent Grand Plus': require('./assets/products/kent-grand-plus.jpg'),
  'Aquaguard Delight': require('./assets/products/aquaguard-delight.jpg'),
  'Livpure Bolt': require('./assets/products/livpure-bolt.jpg'),
  'Kent Prime': require('./assets/products/kent-prime.jpg'),
  'Aquaguard Aura': require('./assets/products/aquaguard-aura.jpg'),
  'Pureit Marvella': require('./assets/products/pureit-marvella.jpg'),
  'Livpure Glitz': require('./assets/products/livpure-glitz.jpg'),
  'Kent Grand Star': require('./assets/products/kent-grand-star.jpg'),
  'Aqua RO UV': require('./assets/products/aqua-ro-uv.jpg'),
  'Pureit Classic': require('./assets/products/pureit-classic.jpg'),
  'Kent Elite': require('./assets/products/kent-elite.jpg'),
  'Livpure Smart': require('./assets/products/livpure-smart.jpg'),

  'Hot and Cold Dispenser': require('./assets/products/hot-cold-dispenser.jpg'),
  'Table Top Dispenser': require('./assets/products/table-top-dispenser.jpg'),
  'Floor Standing Dispenser': require('./assets/products/floor-standing-dispenser.jpg'),
  'Mini Water Dispenser': require('./assets/products/mini-water-dispenser.jpg'),
  'Office Water Dispenser': require('./assets/products/office-water-dispenser.jpg'),
  'Bottom Load Dispenser': require('./assets/products/bottom-load-dispenser.jpg'),
  'Normal Water Dispenser': require('./assets/products/normal-water-dispenser.jpg'),
  'Premium Dispenser': require('./assets/products/premium-dispenser.jpg'),

  'Booster Pump': require('./assets/products/booster-pump.jpg'),
  'RO Pump 75 GPD': require('./assets/products/ro-pump-75gpd.jpg'),
  'RO Pump 100 GPD': require('./assets/products/ro-pump-100gpd.jpg'),
  'RO Pump 24V': require('./assets/products/ro-pump-24v.jpg'),
  'Pressure Pump': require('./assets/products/pressure-pump.jpg'),
  'High Pressure Pump': require('./assets/products/high-pressure-pump.jpg'),
  'Mini RO Pump': require('./assets/products/mini-ro-pump.jpg'),
  'Heavy Duty Pump': require('./assets/products/heavy-duty-pump.jpg'),

  'Sediment Filter': require('./assets/products/sediment-filter.jpg'),
  'Carbon Filter': require('./assets/products/carbon-filter.jpg'),
  'RO Membrane': require('./assets/products/ro-membrane.jpg'),
  'UF Membrane': require('./assets/products/uf-membrane.jpg'),
  'Post Carbon Filter': require('./assets/products/post-carbon-filter.jpg'),
  'Pre Carbon Filter': require('./assets/products/pre-carbon-filter.jpg'),
  'Alkaline Filter': require('./assets/products/alkaline-filter.jpg'),
  'Mineral Filter': require('./assets/products/mineral-filter.jpg'),
  'Inline Filter': require('./assets/products/inline-filter.jpg'),
  'Spun Filter': require('./assets/products/spun-filter.jpg'),
  'Copper Filter': require('./assets/products/copper-filter.jpg'),
  'Taste and Odor Filter': require('./assets/products/taste-odor-filter.jpg'),

  'Water Purifier Tap': require('./assets/products/water-tap.jpg'),
  'RO Storage Tank': require('./assets/products/storage-tank.jpg'),
  'SMPS Power Supply': require('./assets/products/smps-power-supply.jpg'),
  'Solenoid Valve': require('./assets/products/solenoid-valve.jpg'),
  'Flow Restrictor': require('./assets/products/flow-restrictor.jpg'),
  'Float Valve': require('./assets/products/float-valve.jpg'),
  'Pressure Switch': require('./assets/products/pressure-switch.jpg'),
  'Elbow Connector': require('./assets/products/elbow-connector.jpg'),
  'RO Water Pipe': require('./assets/products/water-pipe.jpg'),
  'Filter Housing': require('./assets/products/filter-housing.jpg'),
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

async function registerForPushNotificationsAsync() {
  try {
    if (!Device.isDevice) {
      console.log('Push notifications require a physical device.');
      return null;
    }

    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } =
        await Notifications.requestPermissionsAsync();

      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Notification permission not granted.');
      return null;
    }

    if (Device.osName === 'Android') {
      await Notifications.setNotificationChannelAsync(
        'califnco-orders',
        {
          name: 'Califnco Orders',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          
        }
      );
    }

    const projectId =
      Constants.easConfig?.projectId ||
      Constants.expoConfig?.extra?.eas?.projectId;

    if (!projectId) {
      console.log('EAS project ID not found.');
      return null;
    }

    const token = await Notifications.getExpoPushTokenAsync({
      projectId,
    });

    console.log('Califnco Expo Push Token:', token.data);

    return token.data;

  } catch (error) {
    console.log('Push registration error:', error);
    return null;
  }
}


export default function App() {
  const [cart, setCart] = useState({});
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [screen, setScreen] = useState('Home');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productQuantity, setProductQuantity] = useState(1);

  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [houseAddress, setHouseAddress] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');

  const mapRef = useRef(null);

  const [deliveryLatitude, setDeliveryLatitude] = useState(null);
  const [deliveryLongitude, setDeliveryLongitude] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);

  const [myOrders, setMyOrders] = useState([]);

  const [placedOrder, setPlacedOrder] = useState(null);

  const [dealerBusinessName, setDealerBusinessName] = useState('');
  const [dealerMobile, setDealerMobile] = useState('');
  const [dealerAddress, setDealerAddress] = useState('');
  const [dealerApplicationStatus, setDealerApplicationStatus] = useState('');
  const [showDealerForm, setShowDealerForm] = useState(false);

  const [isDealer, setIsDealer] = useState(false);
  const [dealerLoading, setDealerLoading] = useState(true);

  // SERVICE BOOKING
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [serviceType, setServiceType] = useState('General Service');
  const [serviceMobile, setServiceMobile] = useState('');
  const [serviceAddress, setServiceAddress] = useState('');
  const [serviceIssue, setServiceIssue] = useState('');



const fetchMyOrders = async () => {
  try {
    if (!auth.currentUser) {
      return;
    }

    const ordersQuery = query(
      collection(db, 'orders'),
      where('userId', '==', auth.currentUser.uid)
    );

    const snapshot = await getDocs(ordersQuery);

    const ordersList = snapshot.docs.map(document => ({
      id: document.id,
      ...document.data(),
    }));

    setMyOrders(ordersList);

  } catch (error) {
    console.log('Fetch Orders Error:', error);
    Alert.alert('Error', 'Unable to load your orders.');
  }
};


const getCurrentDeliveryLocation = async () => {
  try {
    setLocationLoading(true);

    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please allow location access to select your delivery location.'
      );
      return;
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    setDeliveryLatitude(location.coords.latitude);
    setDeliveryLongitude(location.coords.longitude);

    mapRef.current?.injectJavaScript(`
      map.setView([${location.coords.latitude}, ${location.coords.longitude}], 16);
      marker.setLatLng([${location.coords.latitude}, ${location.coords.longitude}]);
      true;
    `);

    Alert.alert(
      'Location Selected',
      'Your current delivery location has been selected successfully.'
    );

  } catch (error) {
    console.log('Location error:', error);
    Alert.alert('Location Error', 'Could not get your current location.');
  } finally {
    setLocationLoading(false);
  }
};


const mapHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <style>
    html, body, #map {
      height: 100%;
      width: 100%;
      margin: 0;
    }
  </style>
</head>
<body>
  <div id="map"></div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const map = L.map('map').setView([13.0827, 80.2707], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    let marker = L.marker([13.0827, 80.2707], {
      draggable: true
    }).addTo(map);

    function sendLocation(lat, lng) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        latitude: lat,
        longitude: lng
      }));
    }

    marker.on('dragend', function() {
      const position = marker.getLatLng();
      sendLocation(position.lat, position.lng);
    });

    map.on('click', function(event) {
      marker.setLatLng(event.latlng);
      sendLocation(event.latlng.lat, event.latlng.lng);
    });
  </script>
</body>
</html>
`;


const placeOrder = async () => {
  try {
    if (!auth.currentUser) {
      Alert.alert('Login Required', 'Please log in before placing an order.');
      return;
    }

    if (cartItems.length === 0) {
      Alert.alert('Empty Cart', 'Please add products before placing an order.');
      return;
    }

    const orderData = {
      userId: auth.currentUser.uid,
      customerName: customerName.trim(),
      mobileNumber: mobileNumber.trim(),
      houseAddress: houseAddress.trim(),
      streetAddress: streetAddress.trim(),
      city: city.trim(),
      pincode: pincode.trim(),
      deliveryLatitude: deliveryLatitude,
      deliveryLongitude: deliveryLongitude,

      items: cartItems.map(item => ({
        productId: item.id,
        name: item.name,
        price: getProductPrice(item),
        quantity: cart[item.id],
      })),
      totalAmount: total,
      status: 'Pending',
    };

    const BACKEND_URL = 'http://10.90.137.244:5000';

    // Create Razorpay order
    const response = await fetch(`${BACKEND_URL}/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: total,
        firebaseUid: auth.currentUser.uid,
        orderData,
      }),
    });

    const paymentOrder = await response.json();

    if (!response.ok || !paymentOrder.success) {
      throw new Error(paymentOrder.message || 'Could not start payment.');
    }

    // Open Razorpay checkout
    await WebBrowser.openBrowserAsync(
      `${BACKEND_URL}/checkout/${paymentOrder.orderId}`
    );

    // Check whether payment was successful

    // Wait for payment verification
let paymentStatus = null;

for (let i = 0; i < 15; i++) {
  const statusResponse = await fetch(
    `${BACKEND_URL}/payment-status/${paymentOrder.orderId}`
  );

  paymentStatus = await statusResponse.json();

  if (paymentStatus.status === 'Paid') {
    break;
  }

  await new Promise(resolve => setTimeout(resolve, 2000));
}

if (paymentStatus?.status !== 'Paid') {
  Alert.alert(
    'Payment Pending',
    'Payment verification is still pending. Please check My Orders before trying again.'
  );
  return;
}




    setPlacedOrder({
      ...orderData,
      orderId: paymentStatus.firestoreOrderId,
      paymentStatus: 'Paid',
      paymentMethod: 'Razorpay',
    });

    setCart({});
    setScreen('OrderConfirmation');

    Alert.alert('Success', 'Payment successful! Your order is confirmed.');

  } catch (error) {
    console.log('Payment Error:', error);
    Alert.alert('Payment Error', error.message);
  }
};


  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);

  const submitServiceBooking = async () => {
  if (
    !serviceMobile.trim() ||
    !serviceAddress.trim() ||
    !serviceIssue.trim()
  ) {
    Alert.alert('Missing Details', 'Please fill in all service details.');
    return;
  }

  if (!/^\d{10}$/.test(serviceMobile.trim())) {
    Alert.alert('Invalid Mobile', 'Enter a valid 10-digit mobile number.');
    return;
  }

  try {
    await addDoc(collection(db, 'serviceBookings'), {
      userId: auth.currentUser.uid,
      email: auth.currentUser.email,
      serviceType,
      mobile: serviceMobile.trim(),
      address: serviceAddress.trim(),
      issue: serviceIssue.trim(),
      status: 'Pending',
      createdAt: serverTimestamp(),
    });

    Alert.alert('Success', 'Your service request has been submitted!');

    setServiceMobile('');
    setServiceAddress('');
    setServiceIssue('');
    setShowServiceForm(false);

  } catch (error) {
    console.log('Service booking error:', error);
    Alert.alert('Error', 'Could not submit service booking.');
  }
};



const submitDealerApplication = async () => {
  if (
    !dealerBusinessName.trim() ||
    !dealerMobile.trim() ||
    !dealerAddress.trim()
  ) {
    Alert.alert('Missing Details', 'Please fill in all dealer details.');
    return;
  }

  if (!/^[0-9]{10}$/.test(dealerMobile.trim())) {
    Alert.alert('Invalid Mobile', 'Enter a valid 10-digit mobile number.');
    return;
  }

  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      Alert.alert('Login Required', 'Please log in first.');
      return;
    }

    const applicationRef = doc(
      db,
      'dealerApplications',
      currentUser.uid
    );

    const existingApplication = await getDoc(applicationRef);

    if (existingApplication.exists()) {
      const status = existingApplication.data().status;
      setDealerApplicationStatus(status);

      Alert.alert(
        'Application Exists',
        `Your dealer application is already ${status}.`
      );
      return;
    }

    await setDoc(applicationRef, {
      userId: currentUser.uid,
      email: currentUser.email,
      businessName: dealerBusinessName.trim(),
      mobile: dealerMobile.trim(),
      businessAddress: dealerAddress.trim(),
      status: 'Pending',
      createdAt: serverTimestamp()
    });

    setDealerApplicationStatus('Pending');
    setShowDealerForm(false);

    Alert.alert(
      'Application Submitted',
      'Your dealer application is waiting for admin approval.'
    );

  } catch (error) {
    Alert.alert('Application Error', error.message);
  }
};


  // Firebase authentication status

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {

        const pushToken = await registerForPushNotificationsAsync();

          if (pushToken) {
            try {
              await setDoc(
                doc(db, 'users', currentUser.uid, 'devices', 'pushToken'),
                {
                  expoPushToken: pushToken,
                  updatedAt: serverTimestamp(),
                }
              );

              console.log('PUSH TOKEN SAVED SUCCESSFULLY');

            } catch (error) {
              console.log('PUSH TOKEN SAVE FAILED:', error.code, error.message);
            }
          }



        try {
          const dealerRef = doc(db, 'dealers', currentUser.uid);
          const dealerSnapshot = await getDoc(dealerRef);

          if (
            dealerSnapshot.exists() &&
            dealerSnapshot.data().status === 'Approved'
          ) {
            setIsDealer(true);
          } else {
            setIsDealer(false);
          }
        } catch (error) {
          console.log('Dealer verification error:', error);
          setIsDealer(false);
        }
      } else {
        setIsDealer(false);
      }

      setDealerLoading(false);
    });

    return unsubscribe;
  }, []);


  // Load products from Firestore
  useEffect(() => {
    const loadProducts = async () => {
      try {
        const querySnapshot = await getDocs(
          collection(db, 'products')
        );

        const productList = querySnapshot.docs.map(document => {
          const data = document.data();

          return {
            id: document.id,
            name: data.name,
            price: data.price,
            description: data.description || '',
            stock: data.stock || 0,
            image: productImages[data.name] || null,
            category:
              data.category === 'Water Purifier'
                ? 'Purifiers'
                : data.category,
            icon: '💧',
          };
        });

        console.log('Products found:', querySnapshot.size);
        setProducts(productList);

      } catch (error) {
        console.log('Product loading error:', error.message);
        Alert.alert('Error', 'Unable to load products.');
      }
    };

    loadProducts();
  }, []);

  // Login and registration
  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing Details', 'Please enter email and password.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Invalid Password', 'Password must contain at least 6 characters.');
      return;
    }

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        Alert.alert('Success', 'Login successful!');

      } else {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        await setDoc(
          doc(db, 'users', userCredential.user.uid),
          {
            email: userCredential.user.email,
            createdAt: serverTimestamp()
          }
        );

        Alert.alert('Success', 'Account created successfully!');
      }

      setEmail('');
      setPassword('');

    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
      setScreen('Home');
      Alert.alert('Success', 'You have logged out.');

    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // Cart calculations
  const cartCount = Object.values(cart).reduce(
    (total, quantity) => total + quantity,
    0
  );

  const cartItems = products.filter(item => cart[item.id]);

  const formatPrice = (price) =>
    '₹' + Number(price || 0).toLocaleString('en-IN');

  const getProductPrice = (product) => {
    const regularPrice = Number(product.price || 0);

    return isDealer
      ? Math.round(regularPrice * 0.90)
      : regularPrice;
  };

  const total = cartItems.reduce(
    (sum, item) => sum + getProductPrice(item) * cart[item.id],
    0
  );

  // Add product to cart
  // Add product to cart with stock validation
const addToCart = (id, quantity = 1) => {
  const product = products.find(item => item.id === id);

  if (!product) {
    Alert.alert('Error', 'Product not found.');
    return;
  }

  const currentQuantity = cart[id] || 0;
  const newQuantity = currentQuantity + quantity;

  if (newQuantity > product.stock) {
    Alert.alert(
      'Stock Limit',
      `Only ${product.stock} items are available. You already have ${currentQuantity} in your cart.`
    );
    return;
  }

  setCart(previous => ({
    ...previous,
    [id]: newQuantity,
  }));
};

  // Open product details
  const openProductDetails = (product) => {
    setSelectedProduct(product);
    setProductQuantity(1);
    setScreen('ProductDetails');
  };

  // Back to home
  const goBackHome = () => {
    setSelectedProduct(null);
    setScreen('Home');
  };

  // Change cart quantity with stock validation
const changeQuantity = (id, amount) => {
  const product = products.find(item => item.id === id);

  setCart(previous => {
    const updated = { ...previous };
    const quantity = (updated[id] || 0) + amount;

    if (quantity <= 0) {
      delete updated[id];
    } else if (product && quantity > product.stock) {
      Alert.alert(
        'Stock Limit',
        `Only ${product.stock} items are available.`
      );
    } else {
      updated[id] = quantity;
    }

    return updated;
  });
};

  // Search products
  const filteredProducts = products.filter((item) => {
  const searchText = search.toLowerCase();

  const matchesSearch =
    item.name.toLowerCase().includes(searchText) ||
    item.category.toLowerCase().includes(searchText);

  const matchesCategory =
    selectedCategory === 'All' ||
    item.category.toLowerCase() === selectedCategory.toLowerCase();

  return matchesSearch && matchesCategory;
});


  return (
    <View style={styles.container}>

      <StatusBar
        backgroundColor="#075985"
        barStyle="light-content"
      />

      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>CALIFNCO</Text>
          <Text style={styles.subtitle}>Pure Water. Healthy Life.</Text>
        </View>

        <TouchableOpacity
          style={styles.cartButton}
          onPress={() => setScreen('Cart')}
        >
          <Text style={styles.cartText}>🛒 {cartCount}</Text>
        </TouchableOpacity>
      </View>

      {/* PROFILE SCREEN */}
      {screen === 'Profile' ? (

        <ScrollView style={styles.cartScreen}>
          <Text style={styles.sectionTitle}>
            {user
              ? 'My Profile'
              : isLogin
                ? 'Customer Login'
                : 'Create Account'}
          </Text>

          {user ? (
            <>
              <View style={styles.profileBox}>
                <Text style={styles.profileIcon}>👤</Text>
                <Text style={styles.productName}>Welcome!</Text>
                <Text style={styles.description}>
                  {user.email}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.checkoutButton}
                onPress={() => {
                  fetchMyOrders();
                  setScreen('MyOrders');
                }}
              >
                <Text style={styles.checkoutText}>My Orders</Text>
              </TouchableOpacity>

              {isDealer && (
                <TouchableOpacity
                  style={styles.checkoutButton}
                  onPress={() => {
                    fetchMyOrders();
                    setScreen('MyOrders');
                  }}
                >
                  <Text style={styles.checkoutText}>
                      🏪 Dealer Order History
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.checkoutButton}
                onPress={handleLogout}
              >
                <Text style={styles.checkoutText}>Logout</Text>
              </TouchableOpacity>

              <View style={{ marginTop: 25, padding: 15, backgroundColor: '#F0F9FF', borderRadius: 12 }}>

                <Text style={{ fontSize: 19, fontWeight: 'bold', marginBottom: 10 }}>
                  🏪 Dealer Account
                </Text>

                
                 {isDealer ? (
  <Text style={{
    fontSize: 16,
    color: '#15803D',
    fontWeight: 'bold',
    marginBottom: 10,
  }}>
    ✓ Dealer Account: Approved
    {'\n'}You can now access wholesale prices with 10% discount.
  </Text>
) : dealerApplicationStatus ? (
  <Text style={{ fontSize: 15, marginBottom: 10 }}>
    Application Status: {dealerApplicationStatus}
  </Text>
) : (
  <>
    <Text style={styles.description}>
      Apply for a dealer account to access wholesale prices and bulk orders.
    </Text>

    <TouchableOpacity
      style={styles.checkoutButton}
      onPress={() => setShowDealerForm(!showDealerForm)}
    >
      <Text style={styles.checkoutText}>
        {showDealerForm ? 'Close Application' : 'Apply as Dealer'}
      </Text>
    </TouchableOpacity>

    {showDealerForm && (
      <>
        <Text style={styles.inputLabel}>Business Name</Text>
        <TextInput
          placeholder="Enter business name"
          value={dealerBusinessName}
          onChangeText={setDealerBusinessName}
          style={styles.authInput}
        />

        <Text style={styles.inputLabel}>Business Mobile Number</Text>
        <TextInput
          placeholder="Enter 10-digit mobile number"
          value={dealerMobile}
          onChangeText={setDealerMobile}
          keyboardType="phone-pad"
          maxLength={10}
          style={styles.authInput}
        />

        <Text style={styles.inputLabel}>Business Address</Text>
        <TextInput
          placeholder="Enter business address"
          value={dealerAddress}
          onChangeText={setDealerAddress}
          style={styles.authInput}
        />

        <TouchableOpacity
          style={styles.checkoutButton}
          onPress={submitDealerApplication}
        >
          <Text style={styles.checkoutText}>
            Submit Dealer Application
          </Text>
        </TouchableOpacity>
      </>
    )}
  </>
)}

                          </View>

              {/* SERVICE BOOKING */}
              <View style={{
                marginTop: 20,
                padding: 15,
                backgroundColor: '#F0F9FF',
                borderRadius: 12,
                marginBottom: 25,
              }}>
                <Text style={{
                  fontSize: 19,
                  fontWeight: 'bold',
                  marginBottom: 10,
                }}>
                  🔧 Service Booking
                </Text>

                <Text style={styles.description}>
                  Book a service for your water purifier.
                </Text>

                <TouchableOpacity
                  style={styles.checkoutButton}
                  onPress={() => setShowServiceForm(!showServiceForm)}
                >
                  <Text style={styles.checkoutText}>
                    {showServiceForm ? 'Close Form' : 'Book a Service'}
                  </Text>
                </TouchableOpacity>

                {showServiceForm && (
                  <>
                    <Text style={styles.inputLabel}>Service Type</Text>

                    {['General Service', 'Repair', 'Filter Replacement', 'Installation'].map(type => (
                      <TouchableOpacity
                        key={type}
                        onPress={() => setServiceType(type)}
                        style={{
                          padding: 10,
                          marginBottom: 7,
                          borderRadius: 8,
                          backgroundColor: serviceType === type ? '#BAE6FD' : '#FFFFFF',
                        }}
                      >
                        <Text>
                          {serviceType === type ? '✓ ' : '○ '}
                          {type}
                        </Text>
                      </TouchableOpacity>
                    ))}

                    <Text style={styles.inputLabel}>Mobile Number</Text>
                    <TextInput
                      placeholder="Enter 10-digit mobile number"
                      value={serviceMobile}
                      onChangeText={setServiceMobile}
                      keyboardType="phone-pad"
                      maxLength={10}
                      style={styles.authInput}
                    />

                    <Text style={styles.inputLabel}>Service Address</Text>
                    <TextInput
                      placeholder="Enter complete address"
                      value={serviceAddress}
                      onChangeText={setServiceAddress}
                      style={styles.authInput}
                    />

                    <Text style={styles.inputLabel}>Describe the Problem</Text>
                    <TextInput
                      placeholder="Describe your service requirement"
                      value={serviceIssue}
                      onChangeText={setServiceIssue}
                      multiline
                      numberOfLines={4}
                      style={[styles.authInput, {
                        height: 90,
                        textAlignVertical: 'top'
                      }]}
                    />

                    <TouchableOpacity
                      style={styles.checkoutButton}
                      onPress={submitServiceBooking}
                    >
                      <Text style={styles.checkoutText}>
                        Submit Service Request
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>

            </>
          ) : (
            <>
              <Text style={styles.inputLabel}>Email Address</Text>

              <TextInput
                placeholder="Enter your email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.authInput}
              />

              <Text style={styles.inputLabel}>Password</Text>

              <TextInput
                placeholder="Minimum 6 characters"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                style={styles.authInput}
              />

              <TouchableOpacity
                style={styles.checkoutButton}
                onPress={handleAuth}
              >
                <Text style={styles.checkoutText}>
                  {isLogin ? 'Login' : 'Register'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setIsLogin(!isLogin)}
              >
                <Text style={styles.switchText}>
                  {isLogin
                    ? "New customer? Create an account"
                    : 'Already registered? Login'}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>

      
) : screen === 'MyOrders' ? (

  /* MY ORDERS SCREEN */
  <ScrollView style={styles.cartScreen}>

    <Text style={styles.sectionTitle}>
      {isDealer ? 'Dealer Order History' : 'My Orders'}
    </Text>

    <TouchableOpacity
      style={styles.backButton}
      onPress={() => setScreen('Profile')}
    >
      <Text style={styles.backButtonText}>← Back to Profile</Text>
    </TouchableOpacity>

    {myOrders.length === 0 ? (
      <Text style={styles.description}>
        No orders found. Start shopping!
      </Text>
    ) : (
      myOrders.map(order => (
        <View
          key={order.id}
          style={{
            backgroundColor: '#F0F9FF',
            padding: 15,
            borderRadius: 12,
            marginBottom: 15,
          }}
        >
          <Text style={{ fontWeight: 'bold', fontSize: 16 }}>
            Order ID: {order.id}
          </Text>

          <Text style={{ marginTop: 8 }}>
            Status: {order.status}
          </Text>

          <Text style={{ marginTop: 5 }}>
            Total: {formatPrice(order.totalAmount)}
          </Text>

          <Text style={{ fontWeight: 'bold', marginTop: 12 }}>
            Products:
          </Text>

          {order.items?.map((item, index) => (
            <Text key={index} style={{ marginTop: 5 }}>
              {item.name} × {item.quantity}
            </Text>
          ))}
        </View>
      ))
    )}

  </ScrollView>

) : screen === 'ProductDetails' ? (


        /* PRODUCT DETAILS SCREEN */
        <ScrollView style={styles.cartScreen}>

          <TouchableOpacity
            style={styles.backButton}
            onPress={goBackHome}
          >
            <Text style={styles.backButtonText}>← Back to Products</Text>
          </TouchableOpacity>

          {selectedProduct && (
            <>
              <View style={styles.detailImageBox}>
                {selectedProduct.image ? (
                  <Image
                    source={selectedProduct.image}
                    style={styles.detailImage}
                    resizeMode="contain"
                  />
                ) : (
                  <Text style={styles.detailEmoji}>💧</Text>
                )}
              </View>

              <Text style={styles.detailName}>
                {selectedProduct.name}
              </Text>

              <Text style={{ color: '#F59E0B', fontSize: 18, marginTop: 8 }}>
                ⭐ 4.5 / 5
              </Text>

              <Text style={styles.detailPrice}>
                {formatPrice(getProductPrice(selectedProduct))}
              </Text>

              <Text style={styles.detailStock}>
                {selectedProduct.stock > 0
                  ? `In Stock: ${selectedProduct.stock}`
                  : 'Out of Stock'}
              </Text>

              <View style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        marginVertical: 20,
                        gap: 20,
                      }}>
                        <Text style={{ fontSize: 16, fontWeight: 'bold' }}>
                          Quantity:
                        </Text>

                        <TouchableOpacity
                          onPress={() => setProductQuantity(Math.max(1, productQuantity - 1))}
                          style={{
                            backgroundColor: '#E0F2FE',
                            padding: 12,
                            borderRadius: 8,
                          }}
                        >
                          <Text style={{ fontSize: 18 }}>−</Text>
                        </TouchableOpacity>

                        <Text style={{ fontSize: 18, fontWeight: 'bold' }}>
                          {productQuantity}
                        </Text>

                        <TouchableOpacity
                          onPress={() => setProductQuantity(
                            Math.min(selectedProduct.stock, productQuantity + 1)
                          )}
                          disabled={productQuantity >= selectedProduct.stock}
                          style={{
                            backgroundColor: '#E0F2FE',
                            padding: 12,
                            borderRadius: 8,
                          }}
                        >
                          <Text style={{ fontSize: 18 }}>+</Text>
                        </TouchableOpacity>
                      </View>

              <Text style={styles.detailHeading}>
                Product Description
              </Text>

              <Text style={styles.detailDescription}>
                {selectedProduct.description ||
                  'Quality water purification product designed to provide clean and healthy water for your family.'}
              </Text>

              <TouchableOpacity
                style={[
                  styles.checkoutButton,
                  selectedProduct.stock <= 0 && styles.disabledButton
                ]}
                disabled={selectedProduct.stock <= 0}
                onPress={() => {
                  addToCart(selectedProduct.id, productQuantity);
                  Alert.alert('Added to Cart', 'Product added successfully!');
                }}
              >
                <Text style={styles.checkoutText}>
                  {selectedProduct.stock > 0
                    ? 'Add to Cart'
                    : 'Out of Stock'}
                </Text>
              </TouchableOpacity>
            </>
          )}

        </ScrollView>


) : screen === 'OrderConfirmation' ? (

  /* ORDER CONFIRMATION SCREEN */
  <ScrollView style={styles.cartScreen}>

    <View style={{
      alignItems: 'center',
      padding: 25,
      backgroundColor: '#F0FDF4',
      borderRadius: 15,
      marginBottom: 20,
    }}>
      <Text style={{ fontSize: 55 }}>🎉</Text>

      <Text style={{
        fontSize: 25,
        fontWeight: 'bold',
        color: '#15803D',
        marginTop: 10,
      }}>
        Order Confirmed!
      </Text>

      <Text style={{
        fontSize: 15,
        color: '#166534',
        marginTop: 8,
        textAlign: 'center',
      }}>
        Thank you for shopping with Califnco.
      </Text>
    </View>

    {placedOrder && (
      <>
        <Text style={styles.sectionTitle}>Payment Details</Text>

        <View style={{
          backgroundColor: '#F0FDF4',
          padding: 15,
          borderRadius: 10,
          marginBottom: 20,
        }}>
          <Text style={{
            color: '#15803D',
            fontWeight: 'bold',
            fontSize: 16,
            marginBottom: 8,
          }}>
            ✓ Payment {placedOrder.paymentStatus || 'Confirmed'}
          </Text>

          <Text style={{ marginBottom: 5 }}>
            Payment Method: {placedOrder.paymentMethod || 'Razorpay'}
          </Text>

          <Text>
            Payment Status: {placedOrder.paymentStatus || 'Paid'}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Order Details</Text>

        <Text style={{ marginBottom: 10 }}>
          Order ID: {placedOrder.orderId}
        </Text>

        <Text style={{
          marginBottom: 20,
          fontWeight: 'bold',
          fontSize: 18,
        }}>
          Total Amount: {formatPrice(placedOrder.totalAmount)}
        </Text>

        <Text style={styles.sectionTitle}>Ordered Products</Text>

        {placedOrder.items.map((item, index) => (
          <View
            key={index}
            style={{
              padding: 12,
              backgroundColor: '#F8FAFC',
              borderRadius: 10,
              marginBottom: 10,
            }}
          >
            <Text style={{ fontWeight: 'bold' }}>
              {item.name}
            </Text>

            <Text>
              Quantity: {item.quantity}
            </Text>

            <Text>
              Price: {formatPrice(item.price * item.quantity)}
            </Text>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Delivery Address</Text>

        <Text style={{ marginBottom: 5 }}>
          {placedOrder.customerName}
        </Text>

        <Text style={{ marginBottom: 5 }}>
          {placedOrder.mobileNumber}
        </Text>

        <Text style={{ marginBottom: 20 }}>
          {placedOrder.houseAddress}, {placedOrder.streetAddress},
          {placedOrder.city} - {placedOrder.pincode}
        </Text>
      </>
    )}

    <TouchableOpacity
      style={styles.checkoutButton}
      onPress={() => {
        setPlacedOrder(null);
        setScreen('Home');
      }}
    >
      <Text style={styles.checkoutText}>
        Continue Shopping
      </Text>
    </TouchableOpacity>

  </ScrollView>

) : screen === 'Checkout' ? (

            /* CHECKOUT SCREEN */
            <ScrollView style={styles.cartScreen}>
              <Text style={styles.sectionTitle}>Delivery Details</Text>

              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                placeholder="Enter your full name"
                value={customerName}
                onChangeText={setCustomerName}
                style={styles.authInput}
              />

              <Text style={styles.inputLabel}>Mobile Number</Text>
              <TextInput
                placeholder="Enter 10-digit mobile number"
                value={mobileNumber}
                onChangeText={setMobileNumber}
                keyboardType="phone-pad"
                maxLength={10}
                style={styles.authInput}
              />

              <Text style={styles.inputLabel}>House / Flat Number</Text>
              <TextInput
                placeholder="Enter house or flat number"
                value={houseAddress}
                onChangeText={setHouseAddress}
                style={styles.authInput}
              />

              <Text style={styles.inputLabel}>Street Address</Text>
              <TextInput
                placeholder="Enter street address"
                value={streetAddress}
                onChangeText={setStreetAddress}
                style={styles.authInput}
              />

              <Text style={styles.inputLabel}>City</Text>
              <TextInput
                placeholder="Enter city"
                value={city}
                onChangeText={setCity}
                style={styles.authInput}
              />

              <Text style={styles.inputLabel}>PIN Code</Text>
              <TextInput
                placeholder="Enter 6-digit PIN code"
                value={pincode}
                onChangeText={setPincode}
                keyboardType="number-pad"
                maxLength={6}
                style={styles.authInput}
              />

              <Text style={styles.sectionTitle}>Select Delivery Location</Text>

              <Text style={{ marginBottom: 8, color: '#555' }}>
                Tap the map or drag the marker to choose your delivery location.
              </Text>

              <WebView
                ref={mapRef}
                originWhitelist={['*']}
                source={{ html: mapHtml }}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                style={{ height: 300, marginVertical: 12 }}
                onMessage={(event) => {
                  try {
                    const coords = JSON.parse(event.nativeEvent.data);

                    console.log('Delivery coordinates:', coords);

                    setDeliveryLatitude(coords.latitude);
                    setDeliveryLongitude(coords.longitude);
                  } catch (error) {
                    console.log('Map location error:', error);
                  }
                }}
              />













                  {/* ORDER SUMMARY */}
                  <View style={{
                    backgroundColor: '#F0F9FF',
                    padding: 15,
                    borderRadius: 12,
                    marginTop: 20,
                    marginBottom: 20,
                  }}>
                    <Text style={{
                      fontSize: 20,
                      fontWeight: 'bold',
                      marginBottom: 15,
                      color: '#075985',
                    }}>
                      Order Summary
                    </Text>

                    {cartItems.map(item => (
                      <View
                        key={item.id}
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          marginBottom: 10,
                        }}
                      >
                        <Text style={{ flex: 1, color: '#333' }}>
                          {item.name} × {cart[item.id]}
                        </Text>

                        <Text style={{ fontWeight: 'bold', color: '#333' }}>
                          {formatPrice(item.price * cart[item.id])}
                        </Text>
                      </View>
                    ))}

                    <View style={{
                      borderTopWidth: 1,
                      borderTopColor: '#CBD5E1',
                      paddingTop: 12,
                      marginTop: 8,
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                    }}>
                      <Text style={{ fontSize: 17, fontWeight: 'bold' }}>
                        Total Amount
                      </Text>

                      <Text style={{
                        fontSize: 17,
                        fontWeight: 'bold',
                        color: '#0284C7',
                      }}>
                        {formatPrice(total)}
                      </Text>
                    </View>
                  </View>

              <TouchableOpacity
                  style={styles.checkoutButton}
                  onPress={() => {
                    if (
                      !customerName.trim() ||
                      !mobileNumber.trim() ||
                      !houseAddress.trim() ||
                      !streetAddress.trim() ||
                      !city.trim() ||
                      !pincode.trim()
                    ) {
                      Alert.alert('Missing Details', 'Please fill in all delivery details.');
                      return;
                    }

                    const enteredMobile = String(mobileNumber).trim();

                    if (enteredMobile.length !== 10 || !/^\d{10}$/.test(enteredMobile)) {
                        Alert.alert(
                          'Invalid Mobile Number',
                          'Please enter exactly 10 digits.'
                        );
                        return;
                    }

                    if (!/^[0-9]{6}$/.test(pincode)) {
                      Alert.alert('Invalid PIN Code', 'Enter a valid 6-digit PIN code.');
                      return;
                    }

                    if (deliveryLatitude === null || deliveryLongitude === null) {
                      Alert.alert(
                        'Select Delivery Location',
                        'Please select your delivery location on the map before placing your order.'
                      );
                      return;
                    }

                    placeOrder();
                  }}
                >
                  <Text style={styles.checkoutText}>Continue</Text>
              </TouchableOpacity>




            </ScrollView>

      ) : screen === 'Home' ? (

        /* HOME SCREEN */
        <ScrollView showsVerticalScrollIndicator={false}>

          <View style={styles.welcome}>
            <Text style={styles.welcomeTitle}>Find Your Perfect</Text>
            <Text style={styles.welcomeHighlight}>Water Purifier</Text>
            <Text style={styles.description}>
              Clean, safe and healthy water for your family.
            </Text>
          </View>

          {/* SEARCH */}
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>🔍</Text>

            <TextInput
              placeholder="Search products..."
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
          </View>

          {/* CATEGORIES */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Shop by Category</Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {['All', ...categories.map(item => item.name)].map(category => (
                      <TouchableOpacity
                        key={category}
                        style={[
                          styles.category,
                          selectedCategory === category && {
                            backgroundColor: '#E0F2FE',
                            borderRadius: 12,
                          },
                        ]}
                        onPress={() => setSelectedCategory(category)}
                      >
                        <View style={styles.categoryIcon}>
                          <Text style={{ fontSize: 25 }}>
                            {category === 'All'
                              ? '🛍️'
                              : categories.find(item => item.name === category)?.icon}
                          </Text>
                        </View>

                        <Text style={styles.categoryName}>
                          {category}
                        </Text>
                      </TouchableOpacity>
                    ))}
            </ScrollView>
          </View>

          {/* BANNER */}
          <View style={styles.banner}>
            <Text style={styles.bannerSmall}>SPECIAL OFFER</Text>
            <Text style={styles.bannerTitle}>Pure Water Starts Here!</Text>
            <Text style={styles.bannerDescription}>
              Explore quality water purification products.
            </Text>
          </View>

          {/* PRODUCTS */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Our Products</Text>

            {filteredProducts.length === 0 && (
              <Text style={styles.empty}>No products found.</Text>
            )}

            <View style={styles.productGrid}>
              {filteredProducts.map(item => (

                <View key={item.id} style={styles.productCard}>

                  {/* CLICKABLE PRODUCT DETAILS AREA */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => openProductDetails(item)}
                  >
                    <View style={styles.productImage}>
                      {item.image ? (
                        <Image
                          source={item.image}
                          style={styles.productPhoto}
                          resizeMode="contain"
                        />
                      ) : (
                        <Text style={styles.productEmoji}>💧</Text>
                      )}
                    </View>

                    <View style={styles.productInfo}>
                      <Text style={styles.productName}>
                        {item.name}
                      </Text>

                      <Text style={styles.productDescription}>
                        {item.description ||
                          'Quality water purifier product'}
                      </Text>

                      <Text style={styles.quantityText}>
                        {item.stock > 0
                          ? `In Stock: ${item.stock}`
                          : 'Out of Stock'}
                      </Text>

                          <Text style={{ color: '#F59E0B', fontSize: 14 }}>
                            ⭐ 4.5 / 5
                          </Text>

                      <Text style={styles.price}>
                        {formatPrice(getProductPrice(item))}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {/* ADD TO CART BUTTON */}
                  <View style={styles.addButtonContainer}>
                    <TouchableOpacity
                      style={[
                        styles.addButton,
                        item.stock <= 0 && styles.disabledButton
                      ]}
                      disabled={item.stock <= 0}
                      onPress={() => addToCart(item.id)}
                    >
                      <Text style={styles.addButtonText}>
                        {item.stock <= 0
                          ? 'Out of Stock'
                          : cart[item.id]
                            ? 'Add More +'
                            : '+ Add to Cart'}
                      </Text>
                    </TouchableOpacity>

                    {cart[item.id] > 0 && (
                      <Text style={styles.quantityText}>
                        In cart: {cart[item.id]}
                      </Text>
                    )}
                  </View>

                </View>
              ))}
            </View>
          </View>
        </ScrollView>

      ) : (

        /* CART SCREEN */
        <ScrollView style={styles.cartScreen}>

          <View style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 15,
              }}>
            <Text style={styles.sectionTitle}>
              {isDealer ? 'Dealer Bulk Order Cart' : 'My Shopping Cart'}
            </Text>

            {cartItems.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  Alert.alert(
                    'Clear Cart',
                    'Are you sure you want to remove all products?',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Clear',
                        style: 'destructive',
                        onPress: () => setCart({}),
                      },
                    ]
                  );
                }}
              >
                <Text style={{ color: '#DC2626', fontWeight: 'bold' }}>
                  Clear Cart
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {cartItems.length === 0 ? (
            <Text style={styles.empty}>Your cart is empty!</Text>
          ) : (
            <>
              {cartItems.map(item => (
                <View key={item.id} style={styles.cartItem}>

                  {item.image ? (
                    <Image
                      source={item.image}
                      style={styles.cartProductImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <Text style={styles.cartEmoji}>{item.icon}</Text>
                  )}

                  <View style={{ flex: 1 }}>
                    <Text style={styles.productName}>{item.name}</Text>

                    <Text style={styles.price}>
                      {formatPrice(getProductPrice(item))}
                    </Text>

                    <View style={styles.quantityRow}>
                      <TouchableOpacity
                        style={styles.qtyButton}
                        onPress={() => changeQuantity(item.id, -1)}
                      >
                        <Text style={styles.qtyText}>−</Text>
                      </TouchableOpacity>

                      <Text style={styles.quantityText}>
                        {cart[item.id]}
                      </Text>

                      <TouchableOpacity
                        style={styles.qtyButton}
                        onPress={() => changeQuantity(item.id, 1)}
                      >
                        <Text style={styles.qtyText}>+</Text>
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      onPress={() => changeQuantity(item.id, -cart[item.id])}
                      style={{ marginTop: 10 }}
                    >
                      <Text style={{ color: '#DC2626', fontWeight: 'bold' }}>
                        Remove
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              <View style={styles.totalBox}>
                <Text style={styles.totalText}>Total Amount</Text>

                <Text style={styles.totalPrice}>
                  {formatPrice(total)}
                </Text>
              </View>

              {/* ORDER SUMMARY */}
                  <View style={{
                    backgroundColor: '#F0F9FF',
                    padding: 15,
                    borderRadius: 12,
                    marginTop: 20,
                    marginBottom: 20,
                  }}>
                    <Text style={{
                      fontSize: 20,
                      fontWeight: 'bold',
                      marginBottom: 15,
                      color: '#075985',
                    }}>
                      Order Summary
                    </Text>

                    {cartItems.map(item => (
                      <View
                        key={item.id}
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          marginBottom: 10,
                        }}
                      >
                        <Text style={{ flex: 1, color: '#333' }}>
                          {item.name} × {cart[item.id]}
                        </Text>

                        <Text style={{ fontWeight: 'bold', color: '#333' }}>
                          {formatPrice(getProductPrice(item) * cart[item.id])}
                        </Text>
                      </View>
                    ))}

                    <View style={{
                      borderTopWidth: 1,
                      borderTopColor: '#CBD5E1',
                      paddingTop: 12,
                      marginTop: 8,
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                    }}>
                      <Text style={{ fontSize: 17, fontWeight: 'bold' }}>
                        Total Amount
                      </Text>

                      <Text style={{ fontSize: 17, fontWeight: 'bold', color: '#0284C7' }}>
                        {formatPrice(total)}
                      </Text>
                    </View>
                  </View>

              <TouchableOpacity
                style={styles.checkoutButton}
               onPress={() => setScreen('Checkout')}
              >
                <Text style={styles.checkoutText}>
                  Proceed to Checkout
                </Text>
              </TouchableOpacity>
            </>
          )}

        </ScrollView>
      )}

      {/* BOTTOM NAVIGATION */}
      <View style={styles.bottomNav}>

        <TouchableOpacity onPress={goBackHome}>
          <Text style={styles.navText}>🏠{'\n'}Home</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={goBackHome}>
          <Text style={styles.navText}>📦{'\n'}Products</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setScreen('Cart')}>
          <Text style={styles.navText}>
            🛒{'\n'}Cart ({cartCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setScreen('Profile')}>
          <Text style={styles.navText}>👤{'\n'}Profile</Text>
        </TouchableOpacity>

      </View>
    </View>
  );
}

// STYLES
const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#f1f5f9'
  },

  header: {
    backgroundColor: '#075985',
    paddingTop: 45,
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },

  brand: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 2
  },

  subtitle: {
    color: '#bae6fd',
    fontSize: 12
  },

  cartButton: {
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 12
  },

  cartText: {
    fontSize: 18,
    color: '#075985',
    fontWeight: 'bold'
  },

  welcome: {
    padding: 20,
    paddingBottom: 10
  },

  welcomeTitle: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#0f172a'
  },

  welcomeHighlight: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#0284c7'
  },

  description: {
    color: '#64748b',
    marginTop: 7,
    fontSize: 13
  },

  searchBox: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 12,
    paddingHorizontal: 14,
    alignItems: 'center'
  },

  searchIcon: {
    fontSize: 18
  },

  searchInput: {
    flex: 1,
    padding: 13
  },

  section: {
    marginTop: 24,
    paddingHorizontal: 20
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 15
  },

  category: {
    alignItems: 'center',
    marginRight: 18,
    width: 70
  },

  categoryIcon: {
    backgroundColor: '#dbeafe',
    width: 57,
    height: 57,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center'
  },

  categoryName: {
    fontSize: 11,
    color: '#334155',
    marginTop: 8
  },

  banner: {
    backgroundColor: '#0369a1',
    marginHorizontal: 20,
    marginTop: 24,
    borderRadius: 16,
    padding: 20
  },

  bannerSmall: {
    color: '#bae6fd',
    fontSize: 11,
    fontWeight: 'bold'
  },

  bannerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 8
  },

  bannerDescription: {
    color: '#e0f2fe',
    fontSize: 12,
    marginTop: 7
  },

  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },

  productCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 14,
    marginBottom: 15,
    overflow: 'hidden',
    elevation: 2
  },

  productImage: {
    height: 125,
    backgroundColor: '#e0f2fe',
    justifyContent: 'center',
    alignItems: 'center'
  },

  productPhoto: {
    width: '90%',
    height: '90%'
  },

  productEmoji: {
    fontSize: 50
  },

  productInfo: {
    padding: 10
  },

  productName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0f172a'
  },

  productDescription: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 5
  },

  price: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0284c7',
    marginTop: 7
  },

  addButtonContainer: {
    paddingHorizontal: 10,
    paddingBottom: 10
  },

  addButton: {
    backgroundColor: '#075985',
    padding: 9,
    borderRadius: 8,
    marginTop: 5,
    alignItems: 'center'
  },

  addButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 11
  },

  disabledButton: {
    backgroundColor: '#94a3b8'
  },

  quantityText: {
    color: '#0284c7',
    fontWeight: 'bold',
    fontSize: 11,
    marginTop: 7
  },

  cartScreen: {
    padding: 20
  },

  cartItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14
  },

  cartEmoji: {
    fontSize: 35
  },

  cartProductImage: {
    width: 65,
    height: 65
  },

  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginTop: 10
  },

  qtyButton: {
    backgroundColor: '#dbeafe',
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },

  qtyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#075985'
  },

  totalBox: {
    backgroundColor: '#fff',
    padding: 18,
    borderRadius: 12,
    marginTop: 15,
    flexDirection: 'row',
    justifyContent: 'space-between'
  },

  totalText: {
    fontSize: 16,
    fontWeight: 'bold'
  },

  totalPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0284c7'
  },

  checkoutButton: {
    backgroundColor: '#075985',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    alignItems: 'center'
  },

  checkoutText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16
  },

  empty: {
    textAlign: 'center',
    color: '#64748b',
    padding: 30
  },

  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0'
  },

  navText: {
    textAlign: 'center',
    fontSize: 11,
    color: '#475569',
    lineHeight: 20
  },

  authInput: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#cbd5e1'
  },

  inputLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#334155',
    marginBottom: 7
  },

  switchText: {
    textAlign: 'center',
    marginTop: 20,
    color: '#0284c7',
    fontWeight: 'bold'
  },

  profileBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 25,
    alignItems: 'center'
  },

  profileIcon: {
    fontSize: 55,
    marginBottom: 15
  },

  backButton: {
    paddingVertical: 12,
    marginBottom: 15
  },

  backButtonText: {
    color: '#0284c7',
    fontSize: 16,
    fontWeight: 'bold'
  },

  detailImageBox: {
    height: 260,
    backgroundColor: '#fff',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20
  },

  detailImage: {
    width: '90%',
    height: '90%'
  },

  detailEmoji: {
    fontSize: 90
  },

  detailName: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#0f172a'
  },

  detailPrice: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#0284c7',
    marginTop: 12
  },

  detailStock: {
    color: '#15803d',
    fontWeight: 'bold',
    marginTop: 10
  },

  detailHeading: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#0f172a',
    marginTop: 25
  },

  detailDescription: {
    color: '#475569',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10
  }

});
