const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { Ticket } = require('../models/Ticket');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('إضافة')
    .setDescription('أضف مستخدماً إلى التذكرة الحالية')
    .addUserOption(opt =>
      opt.setName('المستخدم').setDescription('المستخدم المراد إضافته').setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {
    const ticket = await Ticket.findOne({ channelId: interaction.channel.id, status: 'open' });
    if (!ticket) return interaction.reply({ content: '❌ هذه القناة ليست تذكرة مفتوحة.', ephemeral: true });

    const user = interaction.options.getUser('المستخدم');
    await interaction.channel.permissionOverwrites.edit(user.id, {
      ViewChannel: true,
      SendMessages: true,
      ReadMessageHistory: true,
    });

    await interaction.reply({ content: `✅ تم إضافة ${user} إلى التذكرة.` });
  },
};
