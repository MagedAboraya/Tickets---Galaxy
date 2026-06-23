const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { Ticket } = require('../models/Ticket');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('معلومات_التذكرة')
    .setDescription('اعرض معلومات التذكرة الحالية'),

  async execute(interaction) {
    const ticket = await Ticket.findOne({ channelId: interaction.channel.id });
    if (!ticket) return interaction.reply({ content: '❌ هذه القناة ليست تذكرة.', ephemeral: true });

    const statusMap = { open: '🟢 مفتوحة', closed: '🔴 مغلقة', deleted: '⚫ محذوفة' };

    const embed = new EmbedBuilder()
      .setTitle(`🎫 معلومات التذكرة #${ticket.ticketNumber}`)
      .addFields(
        { name: '👤 صاحب التذكرة', value: `<@${ticket.userId}>`, inline: true },
        { name: '📋 الموضوع', value: ticket.subject, inline: true },
        { name: '📊 الحالة', value: statusMap[ticket.status] || ticket.status, inline: true },
        { name: '✋ مُستلَمة من', value: ticket.claimedBy ? `<@${ticket.claimedBy}>` : 'غير مُستلَمة', inline: true },
        { name: '📅 تاريخ الفتح', value: `<t:${Math.floor(ticket.createdAt.getTime() / 1000)}:F>`, inline: true },
      )
      .setColor(ticket.status === 'open' ? config.colors.success : config.colors.danger)
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
