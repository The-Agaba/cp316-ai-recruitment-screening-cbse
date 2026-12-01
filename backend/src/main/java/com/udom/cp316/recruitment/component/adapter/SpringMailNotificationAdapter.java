package com.udom.cp316.recruitment.component.adapter;

import com.udom.cp316.recruitment.component.api.EmailNotificationComponent;
import com.udom.cp316.recruitment.exception.EmailDeliveryException;
import com.udom.cp316.recruitment.service.FaultSimulationState;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

import java.util.Locale;

/**
 * CBSE Adapter (Glue Code) wrapping Spring Mail (JavaMailSender over SMTP)
 * behind EmailNotificationComponent.
 */
@Component
public class SpringMailNotificationAdapter implements EmailNotificationComponent {

    private final JavaMailSender mailSender;
    private final FaultSimulationState faultSimulationState;
    private final String fromAddress;

    public SpringMailNotificationAdapter(
            JavaMailSender mailSender,
            FaultSimulationState faultSimulationState,
            @Value("${app.mail.from:noreply@recruitment.udom.ac.tz}") String fromAddress
    ) {
        this.mailSender = mailSender;
        this.faultSimulationState = faultSimulationState;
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
        if (faultSimulationState.isSimulateEmailFailure()) {
            throw new EmailDeliveryException(
                    "Simulated SMTP relay connection failure while notifying '" + recipientEmail + "'.");
        }
        if (recipientEmail == null || recipientEmail.isBlank() || !recipientEmail.contains("@")) {
            throw new EmailDeliveryException("Invalid candidate email address: '" + recipientEmail + "'.");
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(recipientEmail);
        message.setSubject(String.format(Locale.ROOT,
                "[UDOM Recruitment Screening] Application Update: %s (%s)", jobTitle, status));
        message.setText(String.format(Locale.ROOT,
                "Dear %s,%n%n"
                        + "Your application for the position '%s' has been processed by the AI-Assisted Recruitment Screening System.%n%n"
                        + "Current Status: %s%n"
                        + "Composite Ranking Score: %.1f / 100.0%n"
                        + "Screening Summary: %s%n%n"
                        + "Regards,%n"
                        + "Recruitment Screening Committee%n"
                        + "CP 316 Group 5 - The University of Dodoma",
                candidateName, jobTitle, status, score, summary));

        try {
            mailSender.send(message);
        } catch (MailException ex) {
            throw new EmailDeliveryException(
                    "SMTP delivery failed for recipient '" + recipientEmail + "': " + ex.getMessage(), ex);
        }
    }
}
