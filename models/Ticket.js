const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
  guildId: { type: String, required: true },
  channelId: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  ticketNumber: { type: Number, required: true },
  subject: { type: String, default: 'لا يوجد موضوع' },
  status: { type: String, enum: ['open', 'closed', 'deleted'], default: 'open' },
  claimedBy: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
  closedAt: { type: Date, default: null },
  transcript: { type: String, default: null },
});

const counterSchema = new mongoose.Schema({
  guildId: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
});

const Ticket = mongoose.model('Ticket', ticketSchema);
const Counter = mongoose.model('Counter', counterSchema);

module.exports = { Ticket, Counter };
