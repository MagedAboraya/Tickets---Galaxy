const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { closeTicket } = require('../utils/ticketManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('إغلاق')
    .setDescription('أغلق التذكرة الحالية')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {
    await interaction.deferReply();
    const result = await closeTicket(interaction.channel, interaction.user);
    if (result.error) return interaction.editReply({ content: `❌ ${result.error}` });
    await interaction.editReply({ content: '✅ جاري إغلاق التذكرة...' });
  },
};
