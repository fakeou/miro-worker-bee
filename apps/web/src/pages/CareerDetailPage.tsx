import { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import { AgentInsightsCard } from "../components/AgentInsightsCard";
import { OpinionSignalsCard } from "../components/OpinionSignalsCard";
import { SkillChangesCard } from "../components/SkillChangesCard";
import { SubroleList } from "../components/SubroleList";
import { TransitionPlaceholder } from "../components/TransitionPlaceholder";
import { TrendChart } from "../components/TrendChart";
import { TrendSummary } from "../components/TrendSummary";
import {
  DataNotReadyError,
  type CareerDetailPayload,
  loadCareers,
} from "../lib/loaders";

export function CareerDetailPage() {
  const { careerId } = useParams();
  const [career, setCareer] = useState<CareerDetailPayload | null>(null);
  const [status, setStatus] = useState<
    "loading" | "ready" | "initializing" | "error" | "missing"
  >("loading");

  useEffect(() => {
    let isActive = true;

    if (!careerId) {
      setCareer(null);
      setStatus("missing");
      return;
    }

    setCareer(null);
    setStatus("loading");

    void loadCareers()
      .then((payload) => {
        if (!isActive) {
          return;
        }

        const nextCareer =
          payload.careers.find((item) => item.careerFamilyId === careerId) ?? null;

        if (!nextCareer) {
          setCareer(null);
          setStatus("missing");
          return;
        }

        setCareer(nextCareer);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (!isActive) {
          return;
        }

        setCareer(null);

        if (error instanceof DataNotReadyError) {
          setStatus("initializing");
          return;
        }

        setStatus("error");
      });

    return () => {
      isActive = false;
    };
  }, [careerId]);

  if (status === "loading") {
    return (
      <section className="page-card detail-page">
        <div className="page-alert" role="status">
          Loading career detail...
        </div>
      </section>
    );
  }

  if (status === "error") {
    return (
      <section className="page-card detail-page">
        <div className="page-alert" role="alert">
          Career detail data could not be loaded.
        </div>
      </section>
    );
  }

  if (status === "initializing") {
    return (
      <section className="page-card detail-page">
        <div className="page-alert" role="status">
          Initial data sync is still running. Career detail will appear once the first dataset is ready.
        </div>
      </section>
    );
  }

  if (!career) {
    return (
      <section className="page-card detail-page">
        <header className="page-header">
          <p className="page-kicker">Career family detail</p>
          <h2 className="page-title">Career family not found</h2>
          <p className="page-copy">
            The selected route does not match the generated detail payload.
          </p>
        </header>

        <div className="route-links">
          <Link className="route-link" to="/">
            Back to homepage
          </Link>
          <Link className="route-link" to="/methodology">
            Read methodology
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page-card detail-page">
      <header className="page-header detail-page-header">
        <div className="detail-page-heading">
          <p className="page-kicker">Career family detail</p>
          <h2 className="page-title">{career.careerFamilyName}</h2>
          <p className="page-copy">
            The market layer reads directly from generated career detail data.
            The action layer stays intentionally inactive until a later release.
          </p>
        </div>

        <div className="route-links">
          <Link className="route-link" to="/">
            Back to homepage
          </Link>
          <Link className="route-link" to="/methodology">
            Read methodology
          </Link>
        </div>
      </header>

      <div className="detail-layer detail-market-layer">
        <TrendSummary summary={career.summary} updatedAt={career.updatedAt} />

        <div className="detail-market-grid">
          <TrendChart trendSeries={career.trendSeries} />
          <SubroleList subroleClusters={career.subroleClusters} />
        </div>

        <SkillChangesCard skillChanges={career.skillChanges} />
        <OpinionSignalsCard opinionSignals={career.opinionSignals} />
        <AgentInsightsCard agentInsights={career.agentInsights} />

        <aside className="detail-panel detail-methodology-panel">
          <div className="detail-panel-header">
            <p className="placeholder-label">Methodology</p>
            <h3 className="detail-panel-title">Inspect the scoring and source notes</h3>
            <p className="detail-panel-copy">
              See how trend index, salary handling, source categories, and V1
              limitations are documented for this reference dataset.
            </p>
          </div>

          <div className="route-links">
            <Link className="route-link" to="/methodology">
              View methodology
            </Link>
          </div>
        </aside>
      </div>

      <TransitionPlaceholder
        careerFamilyName={career.careerFamilyName}
        adjacentCareerFamilies={career.adjacentCareerFamilies}
      />
    </section>
  );
}
