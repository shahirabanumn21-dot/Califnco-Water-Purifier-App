
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const { db } = require('./firebaseAdmin');

const app = express();

app.use(cors());
app.use(express.json());

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const paymentSessions = new Map();

// EMAILJS: Send customer order confirmation
async function sendOrderConfirmationEmail(firebaseUid, orderData, orderId) {
  try {
    const userSnapshot = await db.collection('users').doc(firebaseUid).get();
    const userData = userSnapshot.exists ? userSnapshot.data() : {};

    const toEmail =
      orderData.email ||
      orderData.customerEmail ||
      orderData.userEmail ||
      userData.email;

    if (!toEmail) {
      console.log('Email not sent: Customer email address not found.');
      return;
    }

    const customerName =
      orderData.customerName ||
      userData.name ||
      'Customer';

    const response = await fetch(
      'https://api.emailjs.com/api/v1.0/email/send',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          service_id: process.env.EMAILJS_SERVICE_ID,
          template_id: process.env.EMAILJS_TEMPLATE_ID,
          user_id: process.env.EMAILJS_PUBLIC_KEY,
          template_params: {
            to_email: toEmail,
            customer_name: customerName,
            message:
              'Your Califnco order has been successfully placed and your payment has been received.',
            order_id: orderId,
            reply_to: process.env.EMAILJS_REPLY_TO || '',
          },
        }),
      }
    );

    const result = await response.text();

    if (!response.ok) {
      throw new Error(result);
    }

    console.log('Order confirmation email sent to:', toEmail);
  } catch (error) {
    // Email failure must not cancel a successful payment.
    console.error('EmailJS error:', error.message);
  }
}

app.get('/', (req, res) => {
  res.send('Califnco Payment Backend is running!');
});

// Create Razorpay order
app.post('/create-order', async (req, res) => {
  try {
    const { amount, firebaseUid, orderData } = req.body;

    if (
      !Number.isInteger(Number(amount)) ||
      Number(amount) <= 0 ||
      !firebaseUid ||
      !orderData ||
      orderData.userId !== firebaseUid
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order details',
      });
    }

    const total = Number(amount);

    const razorpayOrder = await razorpay.orders.create({
      amount: total * 100,
      currency: 'INR',
      receipt: 'califnco_' + Date.now(),
    });

    paymentSessions.set(razorpayOrder.id, {
      firebaseUid,
      amount: total,
      orderData,
      status: 'Pending',
      createdAt: Date.now(),
    });

    res.json({
      success: true,
      orderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error('Create order error:', error);

    res.status(500).json({
      success: false,
      message: 'Could not create payment order',
    });
  }
});

// Razorpay checkout page
app.get('/checkout/:orderId', (req, res) => {
  const orderId = req.params.orderId;
  const session = paymentSessions.get(orderId);

  if (!session) {
    return res.status(404).send('Payment session not found.');
  }

  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>CALIFNCO Payment</title>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
    </head>
    <body style="font-family:Arial;text-align:center;padding:30px;">
      <h2>CALIFNCO</h2>
      <p>Secure Razorpay Test Payment</p>
      <p>Amount: ₹${session.amount}</p>
      <button id="payButton" style="padding:15px 30px;background:#075985;color:white;border:0;border-radius:8px;">
        Pay Now
      </button>
      <p id="message"></p>

      <script>
        const options = {
          key: '${process.env.RAZORPAY_KEY_ID}',
          amount: '${session.amount * 100}',
          currency: 'INR',
          name: 'CALIFNCO',
          description: 'Water Purifier Order',
          order_id: '${orderId}',

          handler: async function (response) {
            document.getElementById('message').innerText =
              'Verifying payment...';

            try {
              const result = await fetch('/verify-payment', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify(response)
              });

              const data = await result.json();

              document.getElementById('message').innerText =
                data.success
                  ? 'Payment successful! You can return to the Califnco app.'
                  : data.message;

            } catch (error) {
              document.getElementById('message').innerText =
                'Verification failed. Please contact support.';
            }
          },

          theme: {
            color: '#075985'
          }
        };

        document.getElementById('payButton').onclick = function () {
          const checkout = new Razorpay(options);

          checkout.on('payment.failed', function () {
            document.getElementById('message').innerText =
              'Payment failed. Please try again.';
          });

          checkout.open();
        };
      </script>
    </body>
    </html>
  `);
});

// Verify Razorpay payment and save order

// Send Android push notification through Expo
async function sendPushNotification(expoPushToken, title, body, data = {}) {
  if (!expoPushToken) {
    console.log('Push notification skipped: Token not found.');
    return;
  }

  try {
    const response = await fetch(
      'https://exp.host/--/api/v2/push/send',
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: expoPushToken,
          sound: 'default',
          title,
          body,
          data,
          channelId: 'califnco-orders',
        }),
      }
    );

    const result = await response.json();

    if (!response.ok || result.data?.status === 'error') {
      console.error('Push notification failed:', result);
      return;
    }

    console.log('Expo push notification response:', result);
  } catch (error) {
    console.error('Push notification error:', error.message);
  }
}

app.post('/verify-payment', async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    const session = paymentSessions.get(razorpay_order_id);

    if (!session) {
      return res.status(400).json({
        success: false,
        message: 'Payment session not found',
      });
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(razorpay_order_id + '|' + razorpay_payment_id)
      .digest('hex');

    const expected = Buffer.from(expectedSignature, 'hex');
    const received = Buffer.from(razorpay_signature || '', 'hex');

    const valid =
      expected.length === received.length &&
      expected.length > 0 &&
      crypto.timingSafeEqual(expected, received);

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed',
      });
    }

    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    if (
      payment.status !== 'captured' ||
      payment.order_id !== razorpay_order_id ||
      payment.amount !== session.amount * 100
    ) {
      return res.status(400).json({
        success: false,
        message: 'Payment is not captured or amount does not match',
      });
    }

    if (session.status === 'Paid') {
      return res.json({
        success: true,
        orderId: session.firestoreOrderId,
        message: 'Payment already verified',
      });
    }

    const firestoreOrder = {
      ...session.orderData,
      paymentStatus: 'Paid',
      paymentMethod: 'Razorpay',
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      status: 'Pending',
      createdAt: new Date(),
    };

    const orderRef = await db.collection('orders').add(firestoreOrder);

    session.status = 'Paid';
    session.firestoreOrderId = orderRef.id;

    // Send confirmation email without interrupting payment confirmation.
    await sendOrderConfirmationEmail(
      session.firebaseUid,
      session.orderData,
      orderRef.id
    );

    await sendOrderConfirmationSMS(
        session.orderData,
        orderRef.id
        );


// Send order confirmation push notification
try {
  const userDoc = await db
    .collection('users')
    .doc(session.firebaseUid)
    .collection('devices')
    .doc('pushToken')
    .get();

  if (userDoc.exists) {
    const expoPushToken = userDoc.data().expoPushToken;

    await sendPushNotification(
      expoPushToken,
      'Order Placed Successfully!',
      `Your Califnco order ${orderRef.id} has been placed. Payment received.`,
      {
        orderId: orderRef.id,
        type: 'order_confirmation',
      }
    );
  } else {
    console.log('Push notification skipped: Device token document not found.');
  }
} catch (pushError) {
  console.error('Order push notification error:', pushError.message);
}        


async function sendOrderConfirmationSMS(orderData, orderId) {
  try {
    let phone =
      orderData.mobileNumber ||
      orderData.phone ||
      orderData.mobile;

    if (!phone) {
      console.log('SMS not sent: Customer mobile number not found.');
      return;
    }

    phone = String(phone).replace(/\s+/g, '').replace(/-/g, '');

    // Convert Indian 10-digit numbers to international format.
    if (/^[6-9]\d{9}$/.test(phone)) {
      phone = '+91' + phone;
    } else if (/^91[6-9]\d{9}$/.test(phone)) {
      phone = '+' + phone;
    }

    if (!/^\+\d{10,15}$/.test(phone)) {
      console.log('SMS not sent: Invalid mobile number format.');
      return;
    }

    const response = await fetch(
      'https://api.textbee.dev/api/v1/gateway/send-sms',
      {
        method: 'POST',
        headers: {
          'x-api-key': process.env.TEXTBEE_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipients: [phone],
          message:
            `Califnco: Your order ${orderId} has been placed successfully. Payment received. Thank you for shopping with us!`,
        }),
      }
    );

    const result = await response.text();

    if (!response.ok) {
      throw new Error(result);
    }

    console.log('Order confirmation SMS accepted for:', phone);
    console.log('TextBee response:', result);
  } catch (error) {
    console.error('TextBee SMS error:', error.message);
  }
}



    res.json({
      success: true,
      orderId: orderRef.id,
      message: 'Payment verified and order saved',
    });
  } catch (error) {
    console.error('Payment verification error:', error);

    res.status(500).json({
      success: false,
      message: 'Could not verify payment',
    });
  }
});

// Check payment status
app.get('/payment-status/:orderId', (req, res) => {
  const session = paymentSessions.get(req.params.orderId);

  if (!session) {
    return res.status(404).json({
      success: false,
      status: 'Not Found',
    });
  }

  res.json({
    success: true,
    status: session.status,
    firestoreOrderId: session.firestoreOrderId || null,
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Califnco Payment Backend running on port ${PORT}`);
});
