package com.udom.cp316.recruitment.config;

import com.udom.cp316.recruitment.entity.JobPosting;
import com.udom.cp316.recruitment.entity.User;
import com.udom.cp316.recruitment.entity.UserRole;
import com.udom.cp316.recruitment.repository.JobPostingRepository;
import com.udom.cp316.recruitment.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final JobPostingRepository jobPostingRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            UserRepository userRepository,
            JobPostingRepository jobPostingRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.jobPostingRepository = jobPostingRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (!userRepository.existsByEmailIgnoreCase("recruiter@udom.ac.tz")) {
            userRepository.save(new User(
                    "Recruiter Admin (Group 5)",
                    "recruiter@udom.ac.tz",
                    passwordEncoder.encode("Recruiter123!"),
                    UserRole.RECRUITER
            ));
        }

        if (!userRepository.existsByEmailIgnoreCase("candidate@udom.ac.tz")) {
            userRepository.save(new User(
                    "Demo Candidate",
                    "candidate@udom.ac.tz",
                    passwordEncoder.encode("Candidate123!"),
                    UserRole.CANDIDATE
            ));
        }

        if (jobPostingRepository.count() == 0) {
            JobPosting javaRole = new JobPosting();
            javaRole.setTitle("Senior Java & Spring Boot Engineer");
            javaRole.setDepartment("Software Engineering");
            javaRole.setLocation("Dodoma / Hybrid");
            javaRole.setDescription("Design and integrate enterprise CBSE backend services using Java 21, Spring Boot, PostgreSQL, and containerization.");
            javaRole.setRequiredSkills("Java, Spring Boot, PostgreSQL, Docker, REST APIs");
            javaRole.setPreferredSkills("AWS, Spring Security, Microservices, JUnit");
            javaRole.setMinExperienceYears(4.0);
            javaRole.setRequiredEducation("Bachelor's Degree");
            javaRole.setRequiredEducationTier(2);
            javaRole.setPreferredCertifications("AWS Certified Solutions Architect, Oracle Certified");
            jobPostingRepository.save(javaRole);

            JobPosting fullStackRole = new JobPosting();
            fullStackRole.setTitle("Full-Stack React & Spring Developer");
            fullStackRole.setDepartment("Digital Platforms");
            fullStackRole.setLocation("Dar es Salaam / Remote");
            fullStackRole.setDescription("Build responsive React + Bootstrap web interfaces backed by secure Spring Boot REST APIs.");
            fullStackRole.setRequiredSkills("Java, Spring Boot, React, TypeScript, Bootstrap, SQL");
            fullStackRole.setPreferredSkills("Git, Docker, CI/CD");
            fullStackRole.setMinExperienceYears(2.0);
            fullStackRole.setRequiredEducation("Bachelor's Degree");
            fullStackRole.setRequiredEducationTier(2);
            fullStackRole.setPreferredCertifications("Scrum Master, Azure Fundamentals");
            jobPostingRepository.save(fullStackRole);

            JobPosting cloudRole = new JobPosting();
            cloudRole.setTitle("Cloud & DevOps Systems Engineer");
            cloudRole.setDepartment("Infrastructure");
            cloudRole.setLocation("Dodoma");
            cloudRole.setDescription("Automate cloud infrastructure, CI/CD pipelines, and containerized database workloads.");
            cloudRole.setRequiredSkills("Docker, Kubernetes, AWS, Terraform, Linux, CI/CD");
            cloudRole.setPreferredSkills("Python, PostgreSQL, Jenkins");
            cloudRole.setMinExperienceYears(3.0);
            cloudRole.setRequiredEducation("Bachelor's Degree");
            cloudRole.setRequiredEducationTier(2);
            cloudRole.setPreferredCertifications("Certified Kubernetes Administrator, AWS Certified");
            jobPostingRepository.save(cloudRole);
        }
    }
}
