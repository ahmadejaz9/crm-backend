const Sib = require('sib-api-v3-sdk');
require('dotenv').config();

// Initialize Brevo client
const client = Sib.ApiClient.instance;
const apiKey = client.authentications['api-key'];
apiKey.apiKey = process.env.BREVO_API_KEY;

const tranEmailApi = new Sib.TransactionalEmailsApi();

const sendEmail = async (options) => {
  try {
    const sender = {
      email: process.env.EMAIL_USER,
      name: process.env.EMAIL_NAME || 'Zolara Tech'
    };

    const receivers = [{
      email: options.email
    }];

    const emailData = {
      sender,
      to: receivers,
      subject: options.subject,
      htmlContent: options.html || '<p>This email is for your email verification.</p>'
    };

    const response = await tranEmailApi.sendTransacEmail(emailData);
    console.log('✅ Email sent successfully:', response);
    return { success: true, response };
  } catch (error) {
    console.error('❌ Error while sending email:', error);
    throw error;
  }
};

module.exports = sendEmail;
