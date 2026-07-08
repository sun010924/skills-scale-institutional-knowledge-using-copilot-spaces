-- OctoAcme Project Management — Database Schema
-- Covers: projects, users, roles, sprints, backlog items,
--         milestones, risks, retrospectives, and stakeholders.

-- ──────────────────────────────────────────────
-- Users & Roles
-- ──────────────────────────────────────────────

CREATE TABLE roles (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(50)  NOT NULL UNIQUE,  -- e.g. 'Developer', 'Product Manager', 'Project Manager', 'QA'
    description TEXT
);

CREATE TABLE users (
    id         SERIAL PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    email      VARCHAR(255) NOT NULL UNIQUE,
    role_id    INT          NOT NULL REFERENCES roles(id),
    created_at TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────
-- Projects
-- ──────────────────────────────────────────────

CREATE TABLE projects (
    id                SERIAL PRIMARY KEY,
    name              VARCHAR(200) NOT NULL,
    problem_statement TEXT,
    goal              TEXT,                       -- SMART objective
    success_metrics   TEXT,
    status            VARCHAR(30)  NOT NULL DEFAULT 'initiation'
                          CHECK (status IN ('initiation', 'planning', 'execution', 'release', 'closed')),
    project_manager_id  INT          REFERENCES users(id),   -- Project Manager
    product_manager_id  INT          REFERENCES users(id),   -- Product Manager
    created_at        TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────
-- Stakeholders (per project)
-- ──────────────────────────────────────────────

CREATE TABLE stakeholders (
    id                 SERIAL PRIMARY KEY,
    project_id         INT          NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id            INT          NOT NULL REFERENCES users(id),
    communication_need TEXT,                      -- frequency / format of updates required
    UNIQUE (project_id, user_id)
);

-- ──────────────────────────────────────────────
-- Milestones
-- ──────────────────────────────────────────────

CREATE TABLE milestones (
    id          SERIAL PRIMARY KEY,
    project_id  INT          NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title       VARCHAR(200) NOT NULL,
    description TEXT,
    due_date    DATE,
    status      VARCHAR(20)  NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'in_progress', 'completed', 'missed'))
);

-- ──────────────────────────────────────────────
-- Sprints / Iterations
-- ──────────────────────────────────────────────

CREATE TABLE sprints (
    id           SERIAL PRIMARY KEY,
    project_id   INT          NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name         VARCHAR(100) NOT NULL,
    start_date   DATE         NOT NULL,
    end_date     DATE         NOT NULL,
    goal         TEXT,
    status       VARCHAR(20)  NOT NULL DEFAULT 'planned'
                     CHECK (status IN ('planned', 'active', 'completed')),
    CONSTRAINT sprints_dates_check CHECK (end_date >= start_date)
);

-- ──────────────────────────────────────────────
-- Backlog Items (User Stories / Tasks)
-- ──────────────────────────────────────────────

CREATE TABLE backlog_items (
    id                  SERIAL PRIMARY KEY,
    project_id          INT          NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    sprint_id           INT          REFERENCES sprints(id),
    title               VARCHAR(300) NOT NULL,
    description         TEXT,
    acceptance_criteria TEXT,
    priority            VARCHAR(10)  NOT NULL DEFAULT 'medium'
                            CHECK (priority IN ('critical', 'high', 'medium', 'low')),
    estimate            INT,                      -- story points or hours
    status              VARCHAR(20)  NOT NULL DEFAULT 'backlog'
                            CHECK (status IN ('backlog', 'in_progress', 'in_review', 'done', 'cancelled')),
    owner_id            INT          REFERENCES users(id),
    created_at          TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────
-- Risks
-- ──────────────────────────────────────────────

CREATE TABLE risks (
    id               SERIAL PRIMARY KEY,
    project_id       INT          NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    description      TEXT         NOT NULL,
    impact           VARCHAR(10)  NOT NULL CHECK (impact     IN ('high', 'medium', 'low')),
    likelihood       VARCHAR(10)  NOT NULL CHECK (likelihood IN ('high', 'medium', 'low')),
    owner_id         INT          REFERENCES users(id),
    mitigation_plan  TEXT,
    status           VARCHAR(20)  NOT NULL DEFAULT 'open'
                         CHECK (status IN ('open', 'mitigated', 'accepted', 'closed')),
    created_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────
-- Retrospectives
-- ──────────────────────────────────────────────

CREATE TABLE retrospectives (
    id          SERIAL PRIMARY KEY,
    project_id  INT       NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    sprint_id   INT       REFERENCES sprints(id),
    held_on     DATE      NOT NULL,
    summary     TEXT
);

CREATE TABLE retrospective_action_items (
    id               SERIAL PRIMARY KEY,
    retrospective_id INT          NOT NULL REFERENCES retrospectives(id) ON DELETE CASCADE,
    description      TEXT         NOT NULL,
    owner_id         INT          REFERENCES users(id),
    due_date         DATE,
    status           VARCHAR(20)  NOT NULL DEFAULT 'open'
                         CHECK (status IN ('open', 'in_progress', 'done'))
);

-- ──────────────────────────────────────────────
-- Status Updates / Communication Log
-- ──────────────────────────────────────────────

CREATE TABLE status_updates (
    id             SERIAL PRIMARY KEY,
    project_id     INT       NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    author_id      INT       REFERENCES users(id),
    update_type    VARCHAR(20) NOT NULL DEFAULT 'weekly'
                       CHECK (update_type IN ('weekly', 'milestone', 'incident', 'ad_hoc')),
    progress       TEXT,
    next_steps     TEXT,
    risks_blockers TEXT,
    decisions_needed TEXT,
    created_at     TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────
-- Indexes
-- ──────────────────────────────────────────────

CREATE INDEX idx_backlog_items_project   ON backlog_items(project_id);
CREATE INDEX idx_backlog_items_sprint    ON backlog_items(sprint_id);
CREATE INDEX idx_backlog_items_status    ON backlog_items(status);
CREATE INDEX idx_risks_project           ON risks(project_id);
CREATE INDEX idx_sprints_project         ON sprints(project_id);
CREATE INDEX idx_status_updates_project  ON status_updates(project_id);
