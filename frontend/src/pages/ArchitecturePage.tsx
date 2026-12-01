import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Row, Spinner } from 'react-bootstrap';
import { ExternalLink, Layers } from 'lucide-react';
import { componentsApi } from '../api';
import type { ComponentRegistryResponse } from '../types';

export default function ArchitecturePage() {
  const [registry, setRegistry] = useState<ComponentRegistryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    componentsApi
      .getRegistry()
      .then(setRegistry)
      .catch(() => setError('Unable to load live component registry from backend (/api/components/registry).'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="text-muted mt-2">Loading CBSE Component Registry...</p>
      </div>
    );
  }

  if (error || !registry) {
    return <Alert variant="danger">{error}</Alert>;
  }

  return (
    <div>
      <Card className="card-shadow mb-4">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h4 className="fw-bold mb-1 d-flex align-items-center gap-2">
                <Layers size={22} /> CBSE Component Registry and Interfaces
              </h4>
              <div className="text-muted small">
                {registry.institution} | {registry.course} | {registry.group}
              </div>
            </div>
            <Badge bg="dark" className="fs-6">
              {registry.components.length} Integrated Components
            </Badge>
          </div>
        </Card.Body>
      </Card>

      <Row className="g-3">
        {registry.components.map((comp) => {
          const isCustom = comp.category.startsWith('CUSTOM');
          return (
            <Col md={6} key={comp.name}>
              <Card className="h-100 card-shadow">
                <Card.Header className="bg-white d-flex justify-content-between align-items-center">
                  <div>
                    <span className="fw-bold">{comp.name}</span>
                    <div className="text-muted small">{comp.role}</div>
                  </div>
                  <Badge bg={isCustom ? 'success' : 'primary'}>{comp.category}</Badge>
                </Card.Header>
                <Card.Body className="small">
                  <p className="mb-2">{comp.purpose}</p>
                  <div className="mb-2">
                    <strong>Version:</strong> {comp.version} | <strong>License:</strong>{' '}
                    <Badge bg="light" text="dark" className="border">
                      {comp.license}
                    </Badge>
                  </div>
                  <div className="mb-2">
                    <strong>Platform:</strong> {comp.platform}
                  </div>
                  <div className="mb-2">
                    <strong>Provides Interface(s):</strong>
                    <ul className="mb-1 ps-3">
                      {comp.providesInterfaces.map((iface) => (
                        <li key={iface}>
                          <code>{iface}</code>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mb-3">
                    <strong>Requires Interface(s):</strong>
                    <ul className="mb-0 ps-3">
                      {comp.requiresInterfaces.map((iface) => (
                        <li key={iface}>
                          <code>{iface}</code>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {comp.repositoryUrl.startsWith('http') && (
                    <div className="d-flex flex-wrap gap-2">
                      <a
                        href={comp.repositoryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                      >
                        Source Repo <ExternalLink size={12} />
                      </a>
                      <a
                        href={comp.registryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                      >
                        Package Registry <ExternalLink size={12} />
                      </a>
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>
          );
        })}
      </Row>
    </div>
  );
}
