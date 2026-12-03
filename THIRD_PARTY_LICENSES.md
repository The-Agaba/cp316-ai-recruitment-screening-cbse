# Third-Party Component Licenses and Attribution Register

**Course:** CP 316 - SELECTED TOPICS IN SOFTWARE ENGINEERING
**Project:** AI-Assisted Recruitment Screening System (CBSE Architecture)
**Group:** Group 5 (The University of Dodoma - CIVE, Department of Computer Science and Engineering)

This document records every reused software component integrated into the application, its official source repository, package registry coordinates, exact pinned version, and license compliance obligations.

---

## 1. Primary Reused CBSE Components

| # | Component Name | Role in System | Version | License | Official Source Repository | Package Registry |
|---|---|---|---|---|---|---|
| 1 | **Apache PDFBox** | PDF text extraction and page-to-image rendering for OCR fallback | `3.0.3` | Apache-2.0 | https://github.com/apache/pdfbox | https://central.sonatype.com/artifact/org.apache.pdfbox/pdfbox/3.0.3 |
| 2 | **Tesseract OCR (via Tess4J)** | Optical Character Recognition for scanned / image-only PDF resumes | Tesseract `5.x` (`tess4j 5.13.0`) + `eng.traineddata` (`tessdata_fast`) | Apache-2.0 | https://github.com/tesseract-ocr/tesseract (Wrapper: https://github.com/nguyenq/tess4j) | https://central.sonatype.com/artifact/net.sourceforge.tess4j/tess4j/5.13.0 |
| 3 | **Apache OpenNLP** | NLP tokenization and dictionary-based entity/skill extraction | `2.5.1` | Apache-2.0 | https://github.com/apache/opennlp | https://central.sonatype.com/artifact/org.apache.opennlp/opennlp-tools/2.5.1 |
| 4 | **Spring Security** | Authentication, password hashing (BCrypt), stateless JWT & RBAC authorization | `6.4.x` (via Spring Boot `3.4.3`) | Apache-2.0 | https://github.com/spring-projects/spring-security | https://central.sonatype.com/artifact/org.springframework.boot/spring-boot-starter-security |
| 5 | **Spring Mail** | Jakarta Mail SMTP integration for candidate status email notifications | `3.4.3` | Apache-2.0 | https://github.com/spring-projects/spring-boot | https://central.sonatype.com/artifact/org.springframework.boot/spring-boot-starter-mail |
| 6 | **Bootstrap 5 & React-Bootstrap** | Responsive UI component library for Recruiter and Candidate web portals | `bootstrap 5.3.9`, `react-bootstrap 2.10.10` | MIT | https://github.com/twbs/bootstrap | https://www.npmjs.com/package/bootstrap |

---

## 2. Supporting Platform and Test Components

| Component | Purpose | Version | License | Source Repository |
|---|---|---|---|---|
| **Spring Boot / Spring Data JPA** | Application framework, REST controllers, JPA/Hibernate persistence | `3.4.3` | Apache-2.0 | https://github.com/spring-projects/spring-boot |
| **PostgreSQL JDBC Driver** | Relational database connectivity for PostgreSQL 16/18 profile | `42.7.x` | BSD-2-Clause | https://github.com/pgjdbc/pgjdbc |
| **H2 Database Engine** | Embedded PostgreSQL-compatible SQL database (`MODE=PostgreSQL`) for zero-setup demo and tests | `2.3.x` | MPL-2.0 / EPL-1.0 | https://github.com/h2database/h2database |
| **JJWT (Java JWT)** | RFC 7519 JSON Web Token signing and verification | `0.12.6` | Apache-2.0 | https://github.com/jwtk/jjwt |
| **GreenMail** | Real local Jakarta Mail SMTP server for offline demonstration and integration tests | `2.1.2` | Apache-2.0 | https://github.com/greenmail-mail-test/greenmail |
| **React & React Router** | Component-based frontend UI library and client routing | `19.3.1` / `7.18.7` | MIT | https://github.com/facebook/react |
| **Axios** | Promise-based HTTP REST client with JWT request interceptors | `1.21.1` | MIT | https://github.com/axios/axios |
| **Lucide React** | Clean open-source SVG icon components | `0.474.0` | ISC | https://github.com/lucide-icons/lucide |

---

## 3. License Compliance Summary

### Apache License, Version 2.0 (Apache-2.0)
Applies to: Apache PDFBox, Tesseract OCR / Tess4J, `tessdata_fast` (`eng.traineddata`), Apache OpenNLP, Spring Security, Spring Boot / Spring Mail, JJWT, GreenMail.
- **Permitted:** Commercial use, modification, distribution, patent grant, private use.
- **Obligations complied with:**
  1. Preserve original copyright, patent, trademark, and attribution notices in source distributions and documentation.
  2. Include a copy of the Apache-2.0 license notice in documentation/distribution (`THIRD_PARTY_LICENSES.md`).
  3. State significant changes clearly: custom adapters (`PdfBoxExtractorAdapter`, `TesseractOcrAdapter`, `OpenNlpSkillExtractorAdapter`, `SpringMailNotificationAdapter`) wrap unmodified upstream binaries without altering upstream library source code.

### MIT License (MIT)
Applies to: Bootstrap 5, React-Bootstrap, React, Axios.
- **Permitted:** Commercial use, modification, distribution, private use.
- **Obligations complied with:** Preserve the original copyright notice and permission notice in distributions and third-party notices.

### Permissive Compatibility Check
All reused components use permissive open-source licenses (Apache-2.0, MIT, ISC, BSD-2-Clause, MPL-2.0/EPL-1.0), with no GPL/AGPL copyleft conflicts against the project's codebase.
