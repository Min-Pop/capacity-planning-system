---
name: development-flow
description: Complete development workflow from requirement analysis to deployment. Use when starting a new feature, coordinating between agents, or managing the software development lifecycle for the capacity planning system.
---

# Development Flow Skill

## Overview

This skill defines the complete development workflow for the Capacity Planning System, from requirement analysis to deployment.

```mermaid
flowchart TD
    A[Requirement Analysis] --> B{Clear?}
    B -->|No| C[Clarify Requirements]
    C --> A
    B -->|Yes| D[Technical Design]
    D --> E{Approved?}
    E -->|No| D
    E -->|Yes| F[Task Decomposition]
    F --> G1[UI Design]
    F --> G2[Backend Dev]
    F --> G3[QA Prep]
    G1 --> H[Integration]
    G2 --> H
    G3 --> H
    H --> I[Testing]
    I --> J{Pass?}
    J -->|No| K[Fix Issues]
    K --> I
    J -->|Yes| L[Code Review]
    L --> M{Approved?}
    M -->|No| K
    M -->|Yes| N[Deploy]
```

## Phase 1: Requirement Analysis

### Input
- User feature request or bug report
- Business requirements document

### Activities
1. **Understand the Problem**
   - What is the user trying to achieve?
   - What pain points exist?
   - Who are the stakeholders?

2. **Define Scope**
   - What is included in this feature?
   - What is explicitly excluded?
   - What are the constraints?

3. **Identify Dependencies**
   - Does this affect existing features?
   - Are there API changes needed?
   - Database schema changes required?

### Output
- Clear problem statement
- Scope definition
- List of requirements (functional and non-functional)

---

## Phase 2: Technical Design

### Activities
1. **Architecture Decisions**
   - Component structure
   - Data flow
   - API design

2. **Technology Choices**
   - Confirm tech stack alignment
   - Evaluate new libraries if needed

3. **Data Model**
   - Schema changes
   - Migration plan

### Design Document Template

```markdown
## Technical Design: [Feature Name]

### Overview
Brief description of the feature

### Architecture
- Components involved
- Data flow diagram
- API contracts

### Database Changes
- New tables/columns
- Migration scripts needed
- Data migration plan

### API Design
| Method | Path | Description |
|--------|------|-------------|
| GET | /api/xxx | Description |

### UI Design
- Wireframes or mockups
- Component hierarchy
- State management

### Testing Strategy
- Unit test areas
- Integration test scenarios
- E2E test flows

### Rollback Plan
- How to revert if issues occur
```

### Output
- Technical design document
- Architecture diagram
- Task breakdown

---

## Phase 3: Task Decomposition

### Task Types

#### UI Tasks
- Component creation
- Page implementation
- Styling updates
- Chart configurations

#### Backend Tasks
- API endpoint creation
- Business logic implementation
- Database queries
- Migration scripts

#### QA Tasks
- Test case design
- Unit test implementation
- Integration test setup
- E2E test automation

### Task Assignment

Use the task template from each agent's SKILL.md:

```markdown
## Task: [Feature] - [Component]

### Objective
[What to build]

### Scope
- Include: [...]
- Exclude: [...]

### Acceptance Criteria
- [ ] Criterion 1
- [ ] Criterion 2

### Dependencies
- Depends on: [Task ID]
- Blocks: [Task ID]
```

---

## Phase 4: Parallel Development

### Execution Strategy

1. **Backend First** (for new features)
   - Define API contract
   - Create mock endpoints if needed
   - Allow UI development to proceed

2. **UI Development**
   - Use mock data initially
   - Switch to real API when ready
   - Maintain component isolation

3. **QA Preparation**
   - Write test cases
   - Set up test data
   - Prepare automation framework

### Coordination

- Daily sync on progress
- Flag blockers immediately
- Update task status
- Maintain shared documentation

---

## Phase 5: Integration

### Activities

1. **Merge Components**
   - Integrate UI with Backend APIs
   - Verify data flow
   - Test end-to-end

2. **Configuration**
   - Environment variables
   - Feature flags
   - Third-party integrations

3. **Data Setup**
   - Seed data for testing
   - Verify migrations
   - Check data integrity

### Integration Checklist

```markdown
- [ ] API connectivity working
- [ ] Data flowing correctly
- [ ] Authentication/authorization working
- [ ] Error handling tested
- [ ] Performance acceptable
```

---

## Phase 6: Testing

### Test Levels

1. **Unit Tests** (Developer responsibility)
   - Business logic
   - Utility functions
   - Component behavior

2. **Integration Tests** (QA + Developer)
   - API endpoints
   - Database operations
   - Service integrations

3. **E2E Tests** (QA responsibility)
   - User workflows
   - Critical paths
   - Cross-browser testing

### Test Execution

```bash
# Run all tests
npm test
npx playwright test

# Check coverage
npm test -- --coverage

# Generate report
npx playwright show-report
```

### Bug Triage

| Severity | Definition | Response Time |
|----------|-----------|---------------|
| Critical | System down, data loss | Immediate |
| High | Major feature broken | Same day |
| Medium | Workaround exists | Next sprint |
| Low | Cosmetic issues | Backlog |

---

## Phase 7: Code Review

### Review Process

1. **Self Review** (Developer)
   - Run linting
   - Run tests
   - Check code against standards

2. **Peer Review** (Team member)
   - Logic correctness
   - Code style
   - Security concerns

3. **Architect Review** (System Architect)
   - Design alignment
   - Architecture impact
   - Performance implications

### Review Checklist

From `/flow:code-review-flow`

---

## Phase 8: Deployment

### Pre-deployment

- [ ] All tests passing
- [ ] Documentation updated
- [ ] CHANGELOG updated
- [ ] Version bumped
- [ ] Database backups created

### Deployment Steps

1. **Staging Deployment**
   ```bash
   npm run deploy:staging
   ```
   - Verify functionality
   - Run smoke tests
   - Check logs for errors

2. **Production Deployment**
   ```bash
   npm run deploy:production
   ```
   - Deploy during low-traffic period
   - Monitor metrics
   - Have rollback plan ready

### Post-deployment

- [ ] Verify production functionality
- [ ] Monitor error rates
- [ ] Check performance metrics
- [ ] Notify stakeholders

---

## Emergency Procedures

### Rollback

```bash
# Revert to previous version
git revert [commit-hash]
npm run deploy:production

# Restore database (if needed)
./scripts/restore-backup.sh [backup-file]
```

### Hotfix Process

1. Create hotfix branch from production
2. Make minimal fix
3. Fast-track review
4. Deploy immediately
5. Merge back to main

---

## Communication Templates

### Task Assignment
```
@[Agent] - Task assigned: [Description]
Due: [Date]
Priority: [P0/P1/P2]
Dependencies: [List]
Reference: [Design Doc]
```

### Progress Update
```
Status: [In Progress/Blocked/Complete]
Task: [Description]
Progress: [X%]
Blockers: [None/List]
Next Steps: [Description]
```

### Completion Notification
```
✅ Task Complete: [Description]
PR: [Link]
Tests: [Passing/X% coverage]
Notes: [Any important info]
```

---

## Metrics

Track these metrics for continuous improvement:

- **Cycle Time**: From requirement to deployment
- **Defect Rate**: Bugs found per feature
- **Test Coverage**: Percentage of code covered
- **Review Time**: Average code review duration
- **Rollback Frequency**: How often deployments fail

---

**Remember**: Quality over speed. It's better to delay than to deploy broken code.
