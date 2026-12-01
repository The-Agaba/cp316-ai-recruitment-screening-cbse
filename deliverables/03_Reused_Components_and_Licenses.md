# Reused Components & Licenses Register

> **Readable Markdown Edition** | [Download Official PDF Version](03_Reused_Components_and_Licenses.pdf) | [Back to Project README](../README.md)

---

### Register of Reused Software Components

This register documents all externally developed, publicly available software components integrated into the AI-Assisted Recruitment Screening System, along with our newly developed original component and license compliance verification.

| Component | Version | License | Official Repository URL | Package Registry URL | Role in System |
| --- | --- | --- | --- | --- | --- |
| Apache PDFBox | 3.0.3 | Apache-2.0 | https://github.com/apache/pdfbox | https://central.sonatype.com/artifact/org.apache.pdfbox/pdfbox/3.0.3 | Extracts text from digital PDFs and renders scanned pages at 220 DPI. |
| Tesseract OCR (Tess4J) | 5.x / 5.13.0 | Apache-2.0 | https://github.com/tesseract-ocr/tesseract | https://central.sonatype.com/artifact/net.sourceforge.tess4j/tess4j/5.13.0 | Performs OCR on image-only PDF resumes using eng.traineddata. |
| Apache OpenNLP | 2.5.1 | Apache-2.0 | https://github.com/apache/opennlp | https://central.sonatype.com/artifact/org.apache.opennlp/opennlp-tools/2.5.1 | Tokenizes resume text and extracts skills and certifications. |
| Spring Security | 6.4.x | Apache-2.0 | https://github.com/spring-projects/spring-security | https://central.sonatype.com/artifact/org.springframework.boot/spring-boot-starter-security | Provides BCrypt hashing, JWT filter chain, and RBAC. |
| Spring Mail | 3.4.3 | Apache-2.0 | https://github.com/spring-projects/spring-boot | https://central.sonatype.com/artifact/org.springframework.boot/spring-boot-starter-mail | Sends candidate screening and shortlist SMTP emails. |
| Bootstrap 5 | 5.3.9 | MIT | https://github.com/twbs/bootstrap | https://www.npmjs.com/package/bootstrap | Provides responsive UI layout, tables, badges, and modals. |

### Newly Developed Custom Components (Group 5)

CandidateRankingEngine: Original multi-factor scoring engine (Skills 50%, Experience 25%, Education 15%, Certifications 10%) located in com.udom.cp316.recruitment.component.custom.

CBSE Adapters & ResumeScreeningOrchestrator: Original Provides/Requires Java interfaces, adapter glue code, live component trace collector, and published exception hierarchy.

License Compliance Confirmation

Every integrated library uses Apache-2.0, MIT, BSD-2-Clause, ISC, or MPL-2.0/EPL-1.0. Upstream source code was never modified; all integration occurs through documented public APIs and adapter wrappers. Full notices reside in THIRD_PARTY_LICENSES.md.
