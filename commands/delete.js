const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { deleteTicket } = require('../utils/ticketManager');
const { Ticket } = require('../models/Ticket');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('حذف_تذكرة')
    .setDescription('احذف التذكرة الحالية نهائياً')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const ticket = await Ticket.findOne({ channelId: interaction.channel.id });
    if (!ticket) return interaction.reply({ content: '❌ هذه القناة ليست تذكرة.', ephemeral: true });

    await interaction.reply({ content: '🗑️ جاري حذف التذكرة...' });
    await deleteTicket(interaction.channel);
  },
};
