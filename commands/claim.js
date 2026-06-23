const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { Ticket } = require('../models/Ticket');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('استلام')
    .setDescription('استلم التذكرة الحالية كعضو دعم')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {
    const ticket = await Ticket.findOne({ channelId: interaction.channel.id, status: 'open' });
    if (!ticket) return interaction.reply({ content: '❌ هذه القناة ليست تذكرة مفتوحة.', ephemeral: true });

    if (ticket.claimedBy) {
      return interaction.reply({
        content: `❌ هذه التذكرة مُستلَمة بالفعل من قِبل <@${ticket.claimedBy}>.`,
        ephemeral: true,
      });
    }

    ticket.claimedBy = interaction.user.id;
    await ticket.save();

    const embed = new EmbedBuilder()
      .setDescription(`✋ تم استلام التذكرة بواسطة ${interaction.user}.`)
      .setColor(config.colors.success)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
