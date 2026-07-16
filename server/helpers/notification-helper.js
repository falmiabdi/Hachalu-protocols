/**
 * Mock Notification Helper for Hachaaluu Protocols
 * Simulates sending Email and SMS alerts for marketplace transactions,
 * contract signatures, and job applications.
 */

const sendSMS = (phoneNumber, message) => {
  console.log(`[SMS NOTIFICATION] To: ${phoneNumber} | Message: ${message}`);
};

const sendEmail = (emailAddress, subject, body) => {
  console.log(`[EMAIL NOTIFICATION] To: ${emailAddress} | Subject: ${subject}\nBody: ${body}`);
};

const notifyAgentOfNewJob = async (agent, job) => {
  const message = `Hachaaluu Protocols: A new ${job.requiredVehicleType} delivery job is available near you! Payout: ${job.payout} ETB. Browse and apply now.`;
  sendSMS(agent.phone || "+251900000000", message);
};

const notifyPosterOfApplication = async (poster, agent, job) => {
  const subject = `New Bid Application on Job: ${job.itemTitle}`;
  const body = `Hi ${poster.userName},\n\nDelivery agent ${agent.userName || agent.name} has applied to transport your package. Code proposal bid: ${job.payout} ETB. Log in to review their profile and accept the bid.`;
  sendEmail(poster.email, subject, body);
};

const notifyAgentOfSelection = async (agent, job) => {
  const message = `Congratulations! You have been selected for the job: ${job.itemTitle}. Please sign the carriage contract to start the delivery.`;
  sendSMS(agent.phone || "+251900000000", message);
};

module.exports = {
  sendSMS,
  sendEmail,
  notifyAgentOfNewJob,
  notifyPosterOfApplication,
  notifyAgentOfSelection
};
