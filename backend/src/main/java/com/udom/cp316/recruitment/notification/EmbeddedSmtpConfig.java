package com.udom.cp316.recruitment.notification;

import com.icegreen.greenmail.util.GreenMail;
import com.icegreen.greenmail.util.ServerSetup;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Provides an embedded local Jakarta Mail SMTP server (GreenMail) for local development
 * and automated integration tests when APP_MAIL_EMBEDDED is enabled.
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
        if (greenMail != null && greenMail.isRunning()) {
            greenMail.stop();
        }
    }
}
