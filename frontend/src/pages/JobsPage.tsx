import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Col, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import { ArrowRight, Briefcase, GraduationCap, MapPin, Search, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { jobsApi } from '../api';
import { APP_SLOGAN } from '../components/BrandLogo';
import type { AuthUser, JobPosting } from '../types';

interface JobsPageProps {
  user: AuthUser | null;
}

export default function JobsPage({ user }: JobsPageProps) {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');

  useEffect(() => {
    document.documentElement.classList.add('jobs-viewport-locked');
    return () => {
      document.documentElement.classList.remove('jobs-viewport-locked');
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await jobsApi.list();
        if (active) setJobs(list);
      } catch {
        if (active) setError('Unable to load available positions right now.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const departments = useMemo(() => {
    const unique = Array.from(new Set(jobs.map((j) => j.department).filter(Boolean)));
    return ['ALL', ...unique];
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (selectedDept !== 'ALL' && job.department !== selectedDept) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.department.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        job.requiredSkills.toLowerCase().includes(q) ||
        job.description.toLowerCase().includes(q)
      );
    });
  }, [jobs, search, selectedDept]);

  const handleApplyClick = (jobId: number) => {
    if (!user) {
      navigate(`/login?mode=login&redirect=/candidate&jobId=${jobId}`);
      return;
    }
    if (user.role === 'CANDIDATE') {
      navigate(`/candidate?tab=apply&jobId=${jobId}`);
      return;
    }
    navigate(`/dashboard?jobId=${jobId}`);
  };

  return (
    <div className="jobs-page-locked">
      {/* Unified Banner (Pinned) */}
      <section className="job-hero-banner flex-shrink-0">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
          <div>
            <div className="d-inline-flex align-items-center gap-2 small fw-semibold text-uppercase opacity-75 mb-1">
              <Sparkles size={14} />
              <span>{APP_SLOGAN}</span>
            </div>
            <h2 className="fw-bold mb-1">Available Job Positions</h2>
            <p className="mb-0 small opacity-75" style={{ maxWidth: 620 }}>
              Explore active roles across our teams. Review required skills and experience criteria, then apply with your PDF resume for automated match evaluation.
            </p>
          </div>
          {!user && (
            <div className="d-flex gap-2 flex-wrap">
              <Button
                variant="light"
                size="sm"
                className="fw-semibold"
                onClick={() => navigate('/login')}
              >
                Sign In to Apply
              </Button>
              <Button
                variant="outline-light"
                size="sm"
                onClick={() => navigate('/login?mode=register')}
              >
                Register Account
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Search & Department Filter Toolbar (Pinned) */}
      <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-2 flex-shrink-0">
        <InputGroup size="sm" style={{ maxWidth: 380 }}>
          <InputGroup.Text className="criteria-box">
            <Search size={14} />
          </InputGroup.Text>
          <Form.Control
            id="jobs-search-input"
            name="search"
            placeholder="Search role, skill, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </InputGroup>

        <div className="filter-pill-row">
          {departments.map((dept) => (
            <button
              key={dept}
              type="button"
              className={`filter-pill-btn ${selectedDept === dept ? 'active' : ''}`}
              onClick={() => setSelectedDept(dept)}
            >
              {dept === 'ALL' ? `All (${jobs.length})` : dept}
            </button>
          ))}
        </div>
      </div>

      {error && <Alert variant="danger" className="flex-shrink-0 mb-0">{error}</Alert>}

      <div className="jobs-cards-scroll-region">
        {loading ? (
          <div className="text-center py-5 text-muted">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading available positions...
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="criteria-box rounded p-4 text-center text-muted">
            No open positions match your current filter.
          </div>
        ) : (
          <Row className="g-3 m-0">
            {filteredJobs.map((job) => {
              const reqSkills = job.requiredSkills
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
              return (
                <Col key={job.id} md={6} lg={4} className="px-2">
                  <article className="job-card">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-1 mb-2">
                    <Badge bg="primary-subtle" text="primary-emphasis">
                      {job.department}
                    </Badge>
                    <Badge bg="info" text="dark" className="d-inline-flex align-items-center gap-1">
                      <MapPin size={11} />
                      {job.location}
                    </Badge>
                  </div>
                  <h5 className="fw-bold mb-2">{job.title}</h5>

                  <p className="small text-muted mb-3">{job.description}</p>

                  <div className="mb-3">
                    <div className="small fw-semibold mb-1">Required Skills</div>
                    <div className="d-flex flex-wrap gap-1">
                      {reqSkills.map((skill) => (
                        <span key={skill} className="skill-chip">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="criteria-box rounded p-2 px-3 small mb-3 mt-auto">
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <Briefcase size={13} className="text-primary" />
                      <span>Min Experience: {job.minExperienceYears} yrs</span>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <GraduationCap size={13} className="text-info" />
                      <span>Education: {job.requiredEducation}</span>
                    </div>
                  </div>

                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <Button
                      className="btn-brand w-100 d-inline-flex align-items-center justify-content-center gap-2"
                      size="sm"
                      onClick={() => handleApplyClick(job.id)}
                    >
                      <span>
                        {user?.role === 'RECRUITER' ? 'View Pipeline' : 'Apply Now'}
                      </span>
                      <ArrowRight size={14} />
                    </Button>
                  </div>
                  </article>
                </Col>
              );
            })}
          </Row>
        )}
      </div>
    </div>
  );
}
