package com.udom.cp316.recruitment.notification;

/**
 * CBSE Provides Interface for candidate recruitment and account verification email notifications.
 */
public interface EmailNotificationComponent {

    void sendStatusNotification(
            String recipientEmail,
            String candidateName,
            String jobTitle,
            String status,
            double score,
            String summary
    );

    void sendEmailVerification(
            String recipientEmail,
            String fullName,
            String verificationLink
    );
}
