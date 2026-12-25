
import { useEffect, useState } from 'react';

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';

import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  setDoc
} from 'firebase/firestore';

import { auth, db } from './firebase';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [orders, setOrders] = useState([]);
  const [dealerApplications, setDealerApplications] = useState([]);
  const [serviceBookings, setServiceBookings] = useState([]);

  const [error, setError] = useState('');

  // CHECK ADMIN LOGIN
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setIsAdmin(false);
      setChecking(true);

      if (currentUser) {
        try {
          const adminDoc = await getDoc(
            doc(db, 'admins', currentUser.uid)
          );

          setIsAdmin(adminDoc.exists());
        } catch (err) {
          setError('Could not verify admin access: ' + err.message);
        }
      }

      setChecking(false);
    });

    return unsubscribe;
  }, []);

  // LOAD CUSTOMER ORDERS IN REAL TIME
  useEffect(() => {
    if (!user || !isAdmin) {
      setOrders([]);
      return;
    }

    const ordersQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        setOrders(
          snapshot.docs.map((orderDoc) => ({
            id: orderDoc.id,
            ...orderDoc.data()
          }))
        );
      },
      (err) => {
        setError('Could not load orders: ' + err.message);
      }
    );

    return unsubscribe;
  }, [user, isAdmin]);

  // LOAD DEALER APPLICATIONS IN REAL TIME
  useEffect(() => {
    if (!user || !isAdmin) {
      setDealerApplications([]);
      return;
    }

    const dealerQuery = query(
      collection(db, 'dealerApplications'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      dealerQuery,
      (snapshot) => {
        setDealerApplications(
          snapshot.docs.map((dealerDoc) => ({
            id: dealerDoc.id,
            ...dealerDoc.data()
          }))
        );
      },
      (err) => {
        setError('Could not load dealer applications: ' + err.message);
      }
    );

    return unsubscribe;
  }, [user, isAdmin]);

  // LOAD SERVICE BOOKINGS IN REAL TIME
  useEffect(() => {
    if (!user || !isAdmin) {
      setServiceBookings([]);
      return;
    }

    const bookingsQuery = query(
      collection(db, 'serviceBookings'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      bookingsQuery,
      (snapshot) => {
        setServiceBookings(
          snapshot.docs.map((bookingDoc) => ({
            id: bookingDoc.id,
            ...bookingDoc.data()
          }))
        );
      },
      (err) => {
        setError('Could not load service bookings: ' + err.message);
      }
    );

    return unsubscribe;
  }, [user, isAdmin]);

  // UPDATE CUSTOMER ORDER STATUS
  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: newStatus
      });
      setError('');
    } catch (err) {
      setError('Could not update order: ' + err.message);
    }
  };

  // APPROVE OR REJECT DEALER
  const updateDealerStatus = async (dealerId, newStatus) => {
    try {
      const application = dealerApplications.find(
        (dealer) => dealer.id === dealerId
      );

      if (!application) {
        setError('Dealer application not found.');
        return;
      }

      await updateDoc(
        doc(db, 'dealerApplications', dealerId),
        { status: newStatus }
      );

      await setDoc(
        doc(db, 'dealers', dealerId),
        {
          userId: dealerId,
          email: application.email,
          businessName: application.businessName,
          mobile: application.mobile,
          businessAddress: application.businessAddress,
          status: newStatus
        }
      );

      setError('');
    } catch (err) {
      setError('Could not update dealer: ' + err.message);
    }
  };

  // UPDATE SERVICE BOOKING STATUS
  const updateServiceStatus = async (bookingId, newStatus) => {
    try {
      await updateDoc(
        doc(db, 'serviceBookings', bookingId),
        {
          status: newStatus
        }
      );

      setError('');
    } catch (err) {
      setError('Could not update service booking: ' + err.message);
    }
  };

  // FORMAT DATE
  const formatDate = (dateValue) => {
    if (!dateValue) return 'Not available';

    const date = dateValue.toDate
      ? dateValue.toDate()
      : new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return 'Not available';
    }

    return date.toLocaleString('en-IN');
  };

  // ADMIN LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError('Login failed: ' + err.message);
    }
  };

  // LOGOUT
  const handleLogout = async () => {
    await signOut(auth);
    setOrders([]);
    setDealerApplications([]);
    setServiceBookings([]);
    setIsAdmin(false);
  };

  if (checking) {
    return <div className="loading">Checking admin access...</div>;
  }

  if (!user) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={handleLogin}>
          <h1>CALIFNCO</h1>
          <p>Admin Dashboard Login</p>

          <input
            type="email"
            placeholder="Admin email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit">Login</button>

          {error && <p className="error">{error}</p>}
        </form>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="login-page">
        <div className="login-card">
          <h2>Access denied</h2>
          <p>This account is not approved as an administrator.</p>
          <button onClick={handleLogout}>Logout</button>
          {error && <p className="error">{error}</p>}
        </div>
      </div>
    );
  }

  const totalRevenue = orders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0),
    0
  );

  const pendingOrders = orders.filter(
    (order) => order.status === 'Pending'
  ).length;

  const pendingServices = serviceBookings.filter(
    (booking) => booking.status === 'Pending'
  ).length;

  return (
    <div className="dashboard">

      <header className="topbar">
        <div>
          <h1>CALIFNCO</h1>
          <p>Admin Dashboard</p>
        </div>

        <div className="admin-info">
          <span>{user.email}</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className="dashboard-content">

        {/* OVERVIEW */}
        <h2>Overview</h2>

        <section className="stats">

          <div className="stat-card">
            <p>Total Orders</p>
            <h2>{orders.length}</h2>
          </div>

          <div className="stat-card">
            <p>Total Order Value</p>
            <h2>₹{totalRevenue.toLocaleString('en-IN')}</h2>
          </div>

          <div className="stat-card">
            <p>Pending Orders</p>
            <h2>{pendingOrders}</h2>
          </div>

          <div className="stat-card">
            <p>Dealer Applications</p>
            <h2>{dealerApplications.length}</h2>
          </div>

          <div className="stat-card">
            <p>Service Bookings</p>
            <h2>{serviceBookings.length}</h2>
          </div>

          <div className="stat-card">
            <p>Pending Services</p>
            <h2>{pendingServices}</h2>
          </div>

        </section>

        {error && <p className="error">{error}</p>}

        {/* SERVICE DESK */}
        <section className="orders-section">

          <div className="orders-heading">
            <h2>Service Desk</h2>
            <span>Live updates enabled</span>
          </div>

          {serviceBookings.length === 0 ? (
            <p className="empty">
              No service bookings found.
            </p>
          ) : (
            <div className="table-wrapper">
              <table>

                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Customer Email</th>
                    <th>Service Type</th>
                    <th>Mobile</th>
                    <th>Address</th>
                    <th>Issue</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {serviceBookings.map((booking) => (
                    <tr key={booking.id}>

                      <td className="order-id">
                        {booking.id}
                      </td>

                      <td>
                        {booking.email || 'Not available'}
                      </td>

                      <td>
                        {booking.serviceType || 'General Service'}
                      </td>

                      <td>
                        {booking.mobile || 'Not available'}
                      </td>

                      <td>
                        {booking.address || 'Not available'}
                      </td>

                      <td>
                        {booking.issue || 'Not specified'}
                      </td>

                      <td>
                        {formatDate(booking.createdAt)}
                      </td>

                      <td>
                        <select
                          className="status-select"
                          value={booking.status || 'Pending'}
                          onChange={(e) =>
                            updateServiceStatus(
                              booking.id,
                              e.target.value
                            )
                          }
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

        </section>

        {/* DEALER APPLICATIONS */}
        <section className="orders-section">

          <div className="orders-heading">
            <h2>Dealer Applications</h2>
            <span>Live updates enabled</span>
          </div>

          {dealerApplications.length === 0 ? (
            <p className="empty">
              No dealer applications found.
            </p>
          ) : (
            <div className="table-wrapper">
              <table>

                <thead>
                  <tr>
                    <th>Business Name</th>
                    <th>Email</th>
                    <th>Mobile</th>
                    <th>Address</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {dealerApplications.map((dealer) => (
                    <tr key={dealer.id}>

                      <td>{dealer.businessName}</td>
                      <td>{dealer.email}</td>
                      <td>{dealer.mobile}</td>
                      <td>{dealer.businessAddress}</td>
                      <td>{dealer.status}</td>

                      <td>
                        {dealer.status === 'Pending' ? (
                          <div style={{
                            display: 'flex',
                            gap: '8px',
                            flexWrap: 'wrap'
                          }}>

                            <button
                              onClick={() =>
                                updateDealerStatus(
                                  dealer.id,
                                  'Approved'
                                )
                              }
                            >
                              Approve
                            </button>

                            <button
                              onClick={() =>
                                updateDealerStatus(
                                  dealer.id,
                                  'Rejected'
                                )
                              }
                            >
                              Reject
                            </button>

                          </div>
                        ) : (
                          <strong>{dealer.status}</strong>
                        )}
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

        </section>

        {/* CUSTOMER ORDERS */}
        <section className="orders-section">

          <div className="orders-heading">
            <h2>Customer Orders</h2>
            <span>Live updates enabled</span>
          </div>

          {orders.length === 0 ? (
            <p className="empty">
              No customer orders found.
            </p>
          ) : (
            <div className="table-wrapper">
              <table>

                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Mobile</th>
                    <th>Items</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Address</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>

                      <td className="order-id">
                        {order.id}
                      </td>

                      <td>{order.customerName}</td>

                      <td>{order.mobileNumber}</td>

                      <td>
                        {order.items?.map((item, index) => (
                          <div key={index}>
                            {item.name || item.title || 'Product'} × {item.quantity}
                          </div>
                        ))}
                      </td>

                      <td>
                        ₹{Number(order.totalAmount || 0).toLocaleString('en-IN')}
                      </td>

                      <td>
                        <select
                          className="status-select"
                          value={order.status || 'Pending'}
                          onChange={(e) =>
                            updateOrderStatus(
                              order.id,
                              e.target.value
                            )
                          }
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>

                      <td>
                        {[
                          order.houseAddress,
                          order.streetAddress,
                          order.city,
                          order.pincode
                        ].filter(Boolean).join(', ')}
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

        </section>

      </main>
    </div>
  );
}

export default App;
