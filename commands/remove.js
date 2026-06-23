const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { Ticket } = require('../models/Ticket');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('إزالة')
    .setDescription('أزل مستخدماً من التذكرة الحالية')
    .addUserOption(opt =>
      opt.setName('المستخدم').setDescription('المستخدم المراد إزالته').setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {
    const ticket = await Ticket.findOne({ channelId: interaction.channel.id, status: 'open' });
    if (!ticket) return interaction.reply({ content: '❌ هذه القناة ليست تذكرة مفتوحة.', ephemeral: true });

    const user = interaction.options.getUser('المستخدم');
    if (user.id === ticket.userId) {
      return interaction.reply({ content: '❌ لا يمكن إزالة صاحب التذكرة.', ephemeral: true });
    }

    await interaction.channel.permissionOverwrites.delete(user.id);
    await interaction.reply({ content: `✅ تم إزالة ${user} من التذكرة.` });
  },
};
