import QRCode from 'qrcode';

const upiLink = encodeURI(
  'upi://pay?' +
  'pa=8830438869@axl' +         // 👈 your UPI ID (money goes here)
  '&pn=Pratik Raktate' +        // Payee name
  '&am=01.00' +                 // Fixed ₹10
  '&cu=INR' +                   // Currency
  '&tn=Website Order 123' +     // Transaction note
  '&tr=ORD12345'                // Transaction reference
);

// Decode url link for amount
const decoded = decodeURIComponent(upiLink);
const query = decoded.split('?')[1] || '';
const params = new URLSearchParams(query);
const amString = params.get('am');

const amount = parseInt(amString)


// ✅ Save QR as PNG
QRCode.toFile(`${amString}_rs.png`, upiLink, { type: 'png' })
  .then(() => console.log('✅ Saved upi_10rs.png'))
  .catch(err => console.error(err));

// ✅ Or get base64 data URL (for web embedding)
QRCode.toDataURL(upiLink)
  .then(url => {
    console.log('✅ Data URL ready, use this inside <img src="...">');
    console.log(url); // prints the full base64 QR image
  })
  .catch(err => console.error(err));
