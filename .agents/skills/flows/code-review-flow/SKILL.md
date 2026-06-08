---
name: code-review-flow
description: Standardized code review process with checklists for functionality, quality, performance, security, and maintainability. Use when reviewing code submissions from any agent.
---

# Code Review Flow

## Overview

This flow defines the standardized code review process for the Capacity Planning System.

```mermaid
flowchart TD
    A[Developer Submits PR] --> B[Self Review]
    B --> C[Automated Checks]
    C --> D{Pass?}
    D -->|No| E[Fix Issues]
    E --> C
    D -->|Yes| F[Peer Review]
    F --> G{Approved?}
    G -->|No| H[Address Comments]
    H --> F
    G -->|Yes| I[Architect Review]
    I --> J{Approved?}
    J -->|No| H
    J -->|Yes| K[Merge]
```

## Review Levels

### Level 1: Self Review (Developer)

Before submitting, the developer must:

```markdown
- [ ] Code runs without errors
- [ ] All tests pass
- [ ] Linting passes (npm run lint)
- [ ] No console.log debug statements
- [ ] Code follows project conventions
- [ ] Documentation updated
```

### Level 2: Automated Checks

```bash
# Run all automated checks
npm run lint
npm test
npm run test:coverage
```

### Level 3: Peer Review (Team Member)

Another developer reviews for:
- Logic correctness
- Code clarity
- Edge cases

### Level 4: Architect Review (System Architect)

Final review for:
- Architecture alignment
- Design patterns
- Performance impact

## Review Checklist

### Functional Requirements

```markdown
- [ ] Code implements all requirements
- [ ] Edge cases are handled
- [ ] Error handling is complete
- [ ] Input validation present
- [ ] Business logic is correct
```

### Code Quality

```markdown
- [ ] Naming is clear and consistent
- [ ] Functions are focused (single responsibility)
- [ ] No code duplication (DRY principle)
- [ ] Comments explain "why", not "what"
- [ ] Complex logic is documented
- [ ] Magic numbers are constants
```

### Performance

```markdown
- [ ] No N+1 query problems
- [ ] Database queries use indexes
- [ ] Large data sets are paginated
- [ ] No memory leaks
- [ ] Frontend renders efficiently
- [ ] API response time < 1s
```

### Security

```markdown
- [ ] Input is sanitized
- [ ] SQL injection prevented (use parameterized queries)
- [ ] XSS prevention (output encoding)
- [ ] Sensitive data not exposed
- [ ] Authentication checked
- [ ] Authorization validated
```

### Maintainability

```markdown
- [ ] Follows project structure
- [ ] Follows coding standards (AGENTS.md)
- [ ] Test coverage > 80%
- [ ] No TODO comments (create tickets instead)
- [ ] Dependencies are justified
- [ ] Backward compatibility maintained
```

## Review Comments

### Comment Format

```markdown
## [Severity] - [Category] - [Line Number]

**Issue**: Brief description

**Suggestion**: How to fix it

**Why**: Explanation of the problem

**Example**:
```javascript
// Good
const result = await db.query('SELECT * FROM users WHERE id = ?', [userId]);

// Bad
const result = await db.query(`SELECT * FROM users WHERE id = ${userId}`);
```
```

### Severity Levels

| Level | Action Required | Examples |
|-------|----------------|----------|
| 🔴 **Critical** | Must fix before merge | Security issues, broken functionality |
| 🟡 **Warning** | Should fix | Performance issues, code smells |
| 🟢 **Suggestion** | Optional | Style preferences, minor improvements |
| 💡 **Question** | Needs clarification | Unclear logic, missing context |

### Common Review Comments

#### Backend
```markdown
🔴 [Security] - SQL Injection Risk
**Issue**: String concatenation in SQL query
**Suggestion**: Use parameterized queries
**Line**: 45
```

🟡 [Performance] - Missing Index
**Issue**: Query filters on 'week_number' without index
**Suggestion**: Add migration to create index
**Line**: 32
```

🟢 [Style] - Variable Naming
**Issue**: Variable 'x' is not descriptive
**Suggestion**: Use 'projectCount' instead
**Line**: 18
```

#### Frontend
```markdown
🔴 [Functionality] - Missing Error Handling
**Issue**: API call has no catch block
**Suggestion**: Add try-catch and user feedback
**Line**: 67
```

🟡 [Performance] - Unnecessary Re-renders
**Issue**: useEffect dependency array is empty but uses props
**Suggestion**: Add proper dependencies or use useCallback
**Line**: 23
```

💡 [Question] - State Management
**Question**: Why use global state instead of local state?
```

## Review Process

### For Reviewers

1. **Understand the Context**
   - Read the PR description
   - Check linked tickets
   - Understand the requirements

2. **Review in Order**
   - Tests first (do they pass, are they comprehensive)
   - Business logic
   - Error handling
   - Code style

3. **Be Constructive**
   - Explain why, not just what
   - Suggest solutions, don't just point out problems
   - Acknowledge good practices

4. **Respond Promptly**
   - Aim to review within 24 hours
   - Blockers should be reviewed immediately

### For Authors

1. **Prepare Your PR**
   - Write clear description
   - Link related tickets
   - Add screenshots for UI changes
   - Keep changes focused (one feature per PR)

2. **Respond to Comments**
   - Don't take criticism personally
   - Ask for clarification if needed
   - Make requested changes promptly
   - Mark resolved comments

3. **Follow Up**
   - Ensure all comments are addressed
   - Re-request review when ready
   - Thank reviewers

## Approval Criteria

A PR is ready to merge when:

```markdown
- [ ] All critical issues resolved
- [ ] All warnings addressed or justified
- [ ] All tests passing
- [ ] Code coverage maintained
- [ ] Documentation updated
- [ ] At least one approval from peer
- [ ] Architect approval (for significant changes)
- [ ] No merge conflicts
- [ ] Commit history is clean (squashed if needed)
```

## Special Cases

### Emergency Hotfix

```markdown
1. Create hotfix branch from production
2. Make minimal fix
3. One reviewer can approve
4. Deploy immediately
5. Create follow-up ticket for comprehensive fix
```

### Large Refactoring

```markdown
1. Break into smaller PRs if possible
2. Schedule architecture review meeting
3. Test thoroughly on staging
4. Plan rollback strategy
```

### Dependency Updates

```markdown
- [ ] Check changelog for breaking changes
- [ ] Test all affected functionality
- [ ] Security updates get priority
```

## Review Templates

### PR Description Template

```markdown
## Summary
Brief description of changes

## Changes
- Change 1
- Change 2

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests passing
- [ ] Manual testing completed

## Screenshots (if UI changes)
[Add screenshots]

## Related Tickets
Fixes #123
Relates to #456

## Deployment Notes
Any special deployment considerations
```

### Review Summary Template

```markdown
## Review Summary

### 🟢 Approved
No blockers, ready to merge

### Changes Requested
- [ ] Fix critical security issue in auth.js
- [ ] Add error handling for edge case

### Suggestions (optional)
- Consider using destructuring for cleaner code
- Could extract this logic into a helper function

### Questions
- Why was the database query changed to raw SQL?
```

---

**Remember**: Code review is about the code, not the person. Be kind, be thorough, be constructive.
