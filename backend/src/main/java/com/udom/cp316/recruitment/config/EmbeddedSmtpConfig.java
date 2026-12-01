package com.udom.cp316.recruitment.config;

import com.icegreen.greenmail.util.GreenMail;
import com.icegreen.greenmail.util.ServerSetup;
import jakarta.annotation.PreDestroy;
import jakarta.mail.Address;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/**
 * Provides an embedded local Jakarta Mail SMTP server (GreenMail) so Spring Mail
 * executes real SMTP transactions locally during development, demo, and integration tests.
 */
@Configuration
public class EmbeddedSmtpConfig {

    private GreenMail greenMail;

    @Bean
    @ConditionalOnProperty(name = "app.mail.embedded", havingValue = "true", matchIfMissing = true)
    public GreenMail embeddedGreenMail(
            @Value("${spring.mail.port:3025}") int smtpPort,
            @Value("${spring.mail.username:noreply@recruitment.udom.ac.tz}") String username,
            @Value("${spring.mail.password:demo-smtp-pass}") String password
    ) {
        ServerSetup setup = new ServerSetup(smtpPort, "127.0.0.1", ServerSetup.PROTOCOL_SMTP);
        setup.setServerStartupTimeout(5000);
        GreenMail server = new GreenMail(setup);
        server.setUser(username, password);
        server.start();
        this.greenMail = server;
        return server;
    }

    @PreDestroy
    public void shutdown() {
        if (greenMail != null) {
            greenMail.stop();
        }
    }

    public List<CapturedEmail> getCapturedEmails() {
        if (greenMail == null) {
            return List.of();
        }
        MimeMessage[] messages = greenMail.getReceivedMessages();
        List<CapturedEmail> list = new ArrayList<>();
        for (int i = messages.length - 1; i >= 0; i--) {
            MimeMessage msg = messages[i];
            try {
                String from = msg.getFrom() != null && msg.getFrom().length > 0
                        ? msg.getFrom()[0].toString() : "unknown";
                Address[] recipients = msg.getAllRecipients();
                String to = recipients != null
                        ? String.join(", ", Arrays.stream(recipients).map(Address::toString).toList())
                        : "unknown";
                String subject = msg.getSubject() != null ? msg.getSubject() : "(no subject)";
                String body = msg.getContent() != null ? msg.getContent().toString() : "";
                String sentAt = msg.getSentDate() != null ? msg.getSentDate().toInstant().toString() : "";
                list.add(new CapturedEmail(messages.length - i, from, to, subject, body, sentAt));
            } catch (Exception ignored) {
                // Skip malformed test envelope
            }
        }
        return Collections.unmodifiableList(list);
    }

    public void clearEmails() {
        if (greenMail != null) {
            try {
                greenMail.purgeEmailFromAllMailboxes();
            } catch (Exception ignored) {
                // Ignore if already empty
            }
        }
    }

    public record CapturedEmail(
            int sequence,
            String from,
            String to,
            String subject,
            String body,
            String sentAt
    ) {
    }
}
