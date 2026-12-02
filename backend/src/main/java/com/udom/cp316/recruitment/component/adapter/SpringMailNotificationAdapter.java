package com.udom.cp316.recruitment.component.adapter;

import com.udom.cp316.recruitment.component.api.EmailNotificationComponent;
import com.udom.cp316.recruitment.exception.EmailDeliveryException;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * CBSE Adapter wrapping Spring Mail (JavaMailSender over SMTP)
 * behind EmailNotificationComponent, delivering app-themed HTML emails.
 */
@Component
public class SpringMailNotificationAdapter implements EmailNotificationComponent {

    private final JavaMailSender mailSender;
    private final String fromAddress;

    public SpringMailNotificationAdapter(
            JavaMailSender mailSender,
            @Value("${app.mail.from:noreply@talentscreen.local}") String fromAddress
    ) {
        this.mailSender = mailSender;
        this.fromAddress = fromAddress;
    }

    @Override
    public void sendStatusNotification(
            String recipientEmail,
            String candidateName,
            String jobTitle,
            String status,
            double score,
            String summary
    ) {
        validateEmail(recipientEmail);

        String normalizedStatus = status == null ? "SCREENED" : status.trim().toUpperCase(Locale.ROOT);
        String subject = switch (normalizedStatus) {
            case "SHORTLISTED" -> String.format(Locale.ROOT,
                    "[TalentScreen] Congratulations! Shortlisted for %s (%s)", jobTitle, normalizedStatus);
            case "REJECTED" -> String.format(Locale.ROOT,
                    "[TalentScreen] Application Outcome: %s (%s)", jobTitle, normalizedStatus);
            default -> String.format(Locale.ROOT,
                    "[TalentScreen] Application Received & Screened: %s (%s)", jobTitle, normalizedStatus);
        };

        String htmlBody = buildStatusHtml(candidateName, jobTitle, normalizedStatus, score, summary);
        sendHtmlEmail(recipientEmail, subject, htmlBody);
    }

    @Override
    public void sendEmailVerification(
            String recipientEmail,
            String fullName,
            String verificationLink
    ) {
        validateEmail(recipientEmail);
        String subject = "[TalentScreen] Verify Your Email Address";
        String htmlBody = buildVerificationHtml(fullName, verificationLink);
        sendHtmlEmail(recipientEmail, subject, htmlBody);
    }

    private void validateEmail(String recipientEmail) {
        if (recipientEmail == null || recipientEmail.isBlank() || !recipientEmail.contains("@")) {
            throw new EmailDeliveryException("Invalid candidate email address: '" + recipientEmail + "'.");
        }
    }

    private void sendHtmlEmail(String recipientEmail, String subject, String htmlBody) {
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, StandardCharsets.UTF_8.name());
            helper.setFrom(fromAddress);
            helper.setTo(recipientEmail);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);
            mailSender.send(mimeMessage);
        } catch (MailException | MessagingException ex) {
            throw new EmailDeliveryException(
                    "SMTP delivery failed for recipient '" + recipientEmail + "': " + ex.getMessage(), ex);
        }
    }

    private String buildStatusHtml(
            String candidateName,
            String jobTitle,
            String status,
            double score,
            String summary
    ) {
        String safeName = escapeHtml(candidateName);
        String safeJob = escapeHtml(jobTitle);
        String safeSummary = escapeHtml(summary);

        String badgeColor;
        String headline;
        String intro;
        String nextSteps;
        if ("SHORTLISTED".equals(status)) {
            badgeColor = "#059669";
            headline = "You Have Been Shortlisted!";
            intro = "Congratulations! Following our AI-assisted screening and human recruiter evaluation, your profile has been shortlisted for the next stage.";
            nextSteps = "Our recruitment team will follow up shortly with interview scheduling details. Make sure you have completed any pending role Skill Check in your Candidate Portal.";
        } else if ("REJECTED".equals(status)) {
            badgeColor = "#dc2626";
            headline = "Application Status Update";
            intro = "Thank you for applying through TalentScreen. After reviewing your qualifications against this role's criteria, we will not be moving forward for this position at this time.";
            nextSteps = "Your account remains active and you are welcome to explore other open roles across Software Engineering, Cloud, Data & AI, and Digital Platforms.";
        } else {
            badgeColor = "#1d63dc";
            headline = "Application Screened & Logged";
            intro = "Your resume has been received and evaluated against the role criteria on TalentScreen. A recruiter will review your profile manually before shortlisting.";
            nextSteps = "Sign in to your Candidate Portal to inspect your evaluation breakdown and complete your 5-question Skill Verification quiz.";
        }

        return String.format(Locale.ROOT, """
                <!doctype html>
                <html lang="en">
                <body style="margin:0;padding:24px;background-color:#eef4fb;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
                  <table role="presentation" cellpadding="0" cellspacing="0" width="100%%" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #d8e3f0;box-shadow:0 12px 30px rgba(11,29,51,0.08);">
                    <tr>
                      <td style="padding:26px 28px;background:linear-gradient(135deg,#0b1d33 0%%,#1d63dc 60%%,#00b8f4 100%%);color:#ffffff;">
                        <div style="font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;opacity:0.85;">TalentScreen Recruitment</div>
                        <h1 style="margin:8px 0 4px;font-size:22px;line-height:1.25;">%s</h1>
                        <div style="font-size:13px;opacity:0.92;">Right Talent. Right Role.</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:26px 28px;">
                        <p style="margin:0 0 14px;font-size:15px;">Dear <strong>%s</strong>,</p>
                        <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">%s</p>
                        <table role="presentation" cellpadding="0" cellspacing="0" width="100%%" style="background:#f5f9ff;border:1px solid #d8e3f0;border-radius:12px;padding:16px;margin-bottom:18px;">
                          <tr>
                            <td style="padding:4px 0;font-size:13px;color:#475569;">Position</td>
                            <td style="padding:4px 0;font-size:14px;font-weight:700;text-align:right;color:#0f172a;">%s</td>
                          </tr>
                          <tr>
                            <td style="padding:4px 0;font-size:13px;color:#475569;">Current Status</td>
                            <td style="padding:4px 0;text-align:right;">
                              <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:%s;color:#ffffff;font-size:12px;font-weight:700;">%s</span>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:4px 0;font-size:13px;color:#475569;">Composite Match Score</td>
                            <td style="padding:4px 0;font-size:16px;font-weight:700;text-align:right;color:#1d63dc;">%.1f / 100.0</td>
                          </tr>
                        </table>
                        <div style="padding:14px 16px;border-left:4px solid %s;background:#f8fafc;border-radius:6px;margin-bottom:16px;">
                          <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:4px;">Evaluation Summary</div>
                          <div style="font-size:13px;line-height:1.5;color:#1e293b;">%s</div>
                        </div>
                        <p style="margin:0 0 16px;font-size:13px;line-height:1.55;color:#475569;">%s</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:16px 28px;background:#f5f9ff;border-top:1px solid #d8e3f0;font-size:12px;color:#64748b;">
                        Sent automatically by TalentScreen - Smart Recruitment &amp; Candidate Screening.
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """, headline, safeName, intro, safeJob, badgeColor, status, score, badgeColor, safeSummary, nextSteps);
    }

    private String buildVerificationHtml(String fullName, String verificationLink) {
        String safeName = escapeHtml(fullName);
        String safeLink = escapeHtml(verificationLink);
        return String.format(Locale.ROOT, """
                <!doctype html>
                <html lang="en">
                <body style="margin:0;padding:24px;background-color:#eef4fb;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
                  <table role="presentation" cellpadding="0" cellspacing="0" width="100%%" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #d8e3f0;box-shadow:0 12px 30px rgba(11,29,51,0.08);">
                    <tr>
                      <td style="padding:26px 28px;background:linear-gradient(135deg,#0b1d33 0%%,#1d63dc 60%%,#00b8f4 100%%);color:#ffffff;">
                        <div style="font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;opacity:0.85;">TalentScreen Account Security</div>
                        <h1 style="margin:8px 0 4px;font-size:22px;line-height:1.25;">Verify Your Email Address</h1>
                        <div style="font-size:13px;opacity:0.92;">Right Talent. Right Role.</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:26px 28px;">
                        <p style="margin:0 0 14px;font-size:15px;">Hello <strong>%s</strong>,</p>
                        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334155;">
                          Welcome to TalentScreen. Please confirm your email address using the button below so recruiters can deliver interview invitations and application updates reliably.
                        </p>
                        <div style="text-align:center;margin:24px 0;">
                          <a href="%s" style="display:inline-block;padding:12px 26px;border-radius:999px;background:linear-gradient(135deg,#1d63dc 0%%,#00b8f4 100%%);color:#ffffff;font-weight:700;font-size:14px;text-decoration:none;">
                            Verify Email Address
                          </a>
                        </div>
                        <p style="margin:0 0 8px;font-size:12px;color:#64748b;">Or copy and paste this verification link into your browser (valid for 24 hours):</p>
                        <div style="padding:10px 12px;background:#f5f9ff;border:1px solid #d8e3f0;border-radius:8px;font-size:12px;word-break:break-all;color:#1d63dc;">%s</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:16px 28px;background:#f5f9ff;border-top:1px solid #d8e3f0;font-size:12px;color:#64748b;">
                        TalentScreen - Smart Recruitment &amp; Candidate Screening.
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """, safeName, safeLink, safeLink);
    }

    private String escapeHtml(String value) {
        if (value == null) return "";
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
