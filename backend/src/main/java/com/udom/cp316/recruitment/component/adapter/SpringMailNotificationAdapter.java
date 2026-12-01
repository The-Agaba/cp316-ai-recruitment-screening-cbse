package com.udom.cp316.recruitment.component.adapter;

import com.udom.cp316.recruitment.component.api.EmailNotificationComponent;
import com.udom.cp316.recruitment.exception.EmailDeliveryException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

import java.util.Locale;

/**
 * CBSE Adapter wrapping Spring Mail (JavaMailSender over SMTP)
 * behind EmailNotificationComponent.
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
        if (recipientEmail == null || recipientEmail.isBlank() || !recipientEmail.contains("@")) {
            throw new EmailDeliveryException("Invalid candidate email address: '" + recipientEmail + "'.");
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(recipientEmail);
        message.setSubject(String.format(Locale.ROOT,
                "[Recruitment Screening] Application Update: %s (%s)", jobTitle, status));
        message.setText(String.format(Locale.ROOT,
                "Dear %s,%n%n"
                        + "Your application for the position '%s' has been processed by the TalentScreen Recruitment Platform.%n%n"
                        + "Current Status: %s%n"
                        + "Composite Ranking Score: %.1f / 100.0%n"
                        + "Screening Summary: %s%n%n"
                        + "Regards,%n"
                        + "Recruitment Screening Team",
                candidateName, jobTitle, status, score, summary));

        try {
            mailSender.send(message);
        } catch (MailException ex) {
            throw new EmailDeliveryException(
                    "SMTP delivery failed for recipient '" + recipientEmail + "': " + ex.getMessage(), ex);
        }
    }
}
