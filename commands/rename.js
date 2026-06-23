const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { Ticket } = require('../models/Ticket');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('إعادة_تسمية')
    .setDescription('غيّر اسم التذكرة الحالية')
    .addStringOption(opt =>
      opt.setName('الاسم').setDescription('الاسم الجديد للتذكرة').setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {
    const ticket = await Ticket.findOne({ channelId: interaction.channel.id });
    if (!ticket) return interaction.reply({ content: '❌ هذه القناة ليست تذكرة.', ephemeral: true });

    const newName = interaction.options.getString('الاسم');
    await interaction.channel.setName(newName);
    await interaction.reply({ content: `✅ تم إعادة تسمية التذكرة إلى **${newName}**.` });
  },
};
