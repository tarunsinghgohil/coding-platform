# Data Model

## MVP recommendation

Support no-account mode first. Store session state locally.

Add PostgreSQL when you need cloud progress, accounts, shared sets or analytics.

## Entities

### User

```text
id
email / auth subject
createdAt
updatedAt
```

### Skill

```text
id
slug
name
category
isActive
createdAt
```

### Topic

```text
id
skillId
slug
name
description
```

### Problem

```text
id
slug
title
skillId
difficulty
statement
objectives
constraints
starterCode
solutionCode
solutionExplanation
solutionComplexity
sourceMode
createdAt
updatedAt
```

### ProblemTopic

```text
problemId
topicId
```

### Example

```text
id
problemId
input
output
explanation
sortOrder
```

### TestCase

```text
id
problemId
visibility  # visible | hidden
input
expectedOutput
metadata
```

### SourceCitation

```text
id
problemId
title
url
domain
sourceType
```

### Attempt

```text
id
userId?
problemId
language
sourceCode
status
passedTests
failedTests
durationMs
createdAt
```

### PracticeSession

```text
id
userId?
name
language
topic
difficulty
count
sourceMode
createdAt
```

### PracticeSessionProblem

```text
sessionId
problemId
position
status
```

## Database rules

- Do not store provider API keys.
- Encrypt private user data where required.
- Keep full source code only as long as the product needs it.
- Index `problem.skillId`, `problem.difficulty`, `problem.slug`.
- Index attempts by `userId`, `problemId`, `createdAt`.

## Suggested ORM

Drizzle ORM with PostgreSQL.

Alternative: Prisma. Choose one; do not combine both.

## Built-in bank format

Keep MVP seed data in versioned JSON/TypeScript fixtures:

```text
content/problems/javascript/
content/problems/react/
content/problems/html/
content/problems/css/
```

A seed problem can be imported into the same DB schema later.
