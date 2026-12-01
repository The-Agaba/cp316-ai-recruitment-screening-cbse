package com.udom.cp316.recruitment.component.api;

/**
 * CBSE Provides Interface for candidate recruitment email notifications.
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
}
