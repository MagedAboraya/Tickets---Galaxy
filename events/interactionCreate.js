const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  AttachmentBuilder,
  PermissionFlagsBits,
} = require('discord.js');
const { createTicket, closeTicket, reopenTicket, deleteTicket, generateTranscript } = require('../utils/ticketManager');
const { Ticket } = require('../models/Ticket');
const config = require('../config');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    // ── Slash Commands ───────────────────────────────────────────
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;
      try {
        await command.execute(interaction, client);
      } catch (err) {
        console.error('خطأ في تنفيذ الأمر:', err);
        const msg = { content: '❌ حدث خطأ أثناء تنفيذ الأمر.', ephemeral: true };
        if (interaction.replied || interaction.deferred) await interaction.followUp(msg);
        else await interaction.reply(msg);
      }
      return;
    }

    // ── Buttons ──────────────────────────────────────────────────
    if (interaction.isButton()) {
      const { customId } = interaction;

      // ── فتح التذكرة من اللوحة ──
      if (customId === 'ticket_open_panel') {
        const menu = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId('ticket_category_select')
            .setPlaceholder('اختر نوع الدعم...')
            .addOptions([
              { label: 'دعم عام', description: 'مشاكل وأسئلة عامة', value: 'general', emoji: '💬' },
              { label: 'مشكلة تقنية', description: 'أخطاء أو مشاكل في الأنظمة', value: 'technical', emoji: '🔧' },
              { label: 'طلب شراكة', description: 'اقتراحات للتعاون أو الشراكة', value: 'partnership', emoji: '🤝' },
              { label: 'بلاغ عن مخالفة', description: 'الإبلاغ عن سلوك مخالف', value: 'report', emoji: '🚨' },
              { label: 'أخرى', description: 'أي موضوع آخر', value: 'other', emoji: '📌' },
            ])
        );
        await interaction.reply({ content: '**اختر نوع التذكرة:**', components: [menu], ephemeral: true });
        return;
      }

      // ── إغلاق التذكرة ──
      if (customId === 'ticket_close') {
        if (!isStaffOrOwner(interaction)) {
          return interaction.reply({ content: '❌ ليس لديك صلاحية إغلاق هذه التذكرة.', ephemeral: true });
        }
        await interaction.deferReply();
        const result = await closeTicket(interaction.channel, interaction.user);
        if (result.error) return interaction.editReply({ content: `❌ ${result.error}` });
        await interaction.editReply({ content: '✅ جاري إغلاق التذكرة...' });
        return;
      }

      // ── إعادة فتح التذكرة ──
      if (customId === 'ticket_reopen') {
        if (!isStaffOrOwner(interaction)) {
          return interaction.reply({ content: '❌ ليس لديك صلاحية إعادة فتح هذه التذكرة.', ephemeral: true });
        }
        await interaction.deferReply();
        const result = await reopenTicket(interaction.channel, interaction.user);
        if (result.error) return interaction.editReply({ content: `❌ ${result.error}` });
        await interaction.editReply({ content: '✅ تم إعادة فتح التذكرة.' });
        return;
      }

      // ── حذف التذكرة ──
      if (customId === 'ticket_delete') {
        if (!isAdmin(interaction)) {
          return interaction.reply({ content: '❌ فقط المشرفون يمكنهم حذف التذاكر.', ephemeral: true });
        }
        await interaction.reply({ content: '🗑️ جاري حذف التذكرة...' });
        await deleteTicket(interaction.channel);
        return;
      }

      // ── استلام التذكرة (Claim) ──
      if (customId === 'ticket_claim') {
        if (!isStaff(interaction)) {
          return interaction.reply({ content: '❌ فقط فريق الدعم يمكنه استلام التذاكر.', ephemeral: true });
        }
        const ticket = await Ticket.findOne({ channelId: interaction.channel.id, status: 'open' });
        if (!ticket) return interaction.reply({ content: '❌ لم يتم العثور على التذكرة.', ephemeral: true });

        if (ticket.claimedBy) {
          return interaction.reply({ content: `❌ هذه التذكرة مُستلَمة بالفعل من قِبل <@${ticket.claimedBy}>.`, ephemeral: true });
        }

        ticket.claimedBy = interaction.user.id;
        await ticket.save();

        const embed = new EmbedBuilder()
          .setDescription(`✋ تم استلام التذكرة بواسطة ${interaction.user}.`)
          .setColor(config.colors.success);

        await interaction.reply({ embeds: [embed] });
        return;
      }

      // ── نسخ المحادثة ──
      if (customId === 'ticket_transcript') {
        if (!isStaffOrOwner(interaction)) {
          return interaction.reply({ content: '❌ ليس لديك صلاحية لهذا الإجراء.', ephemeral: true });
        }
        await interaction.deferReply({ ephemeral: true });
        try {
          const html = await generateTranscript(interaction.channel);
          const buffer = Buffer.from(html, 'utf-8');
          const attachment = new AttachmentBuilder(buffer, { name: `${interaction.channel.name}.html` });
          await interaction.editReply({ content: '📋 تم إنشاء نسخة المحادثة:', files: [attachment] });
        } catch (err) {
          console.error(err);
          await interaction.editReply({ content: '❌ فشل في إنشاء نسخة المحادثة.' });
        }
        return;
      }
    }

    // ── Select Menu ──────────────────────────────────────────────
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'ticket_category_select') {
        const categoryMap = {
          general: 'دعم عام',
          technical: 'مشكلة تقنية',
          partnership: 'طلب شراكة',
          report: 'بلاغ عن مخالفة',
          other: 'أخرى',
        };
        const subject = categoryMap[interaction.values[0]] || 'دعم عام';

        await interaction.deferUpdate();
        const result = await createTicket(interaction.guild, interaction.user, subject);
        if (result.error) {
          return interaction.followUp({ content: `❌ ${result.error}`, ephemeral: true });
        }
        await interaction.followUp({
          content: `✅ تم فتح تذكرتك: ${result.channel}`,
          ephemeral: true,
        });
      }
    }
  },
};

// ── دوال مساعدة للصلاحيات ─────────────────────────────────────
function isAdmin(interaction) {
  return interaction.member.permissions.has(PermissionFlagsBits.Administrator);
}

function isStaff(interaction) {
  if (isAdmin(interaction)) return true;
  if (!config.supportRoles.length) return isAdmin(interaction);
  return config.supportRoles.some(r => interaction.member.roles.cache.has(r));
}

async function isStaffOrOwner(interaction) {
  if (isStaff(interaction)) return true;
  const ticket = await Ticket.findOne({ channelId: interaction.channel.id });
  return ticket && ticket.userId === interaction.user.id;
}
