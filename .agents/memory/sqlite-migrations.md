---
name: SQLite safe migrations
description: How to safely add new columns to an existing SQLite DB in the Flask app init
---

Pattern used in backend/app/__init__.py after db.create_all():

```python
from sqlalchemy import text
migrations = [
    'ALTER TABLE users ADD COLUMN is_admin BOOLEAN DEFAULT 0',
    'ALTER TABLE users ADD COLUMN is_banned BOOLEAN DEFAULT 0',
]
for sql in migrations:
    try:
        db.session.execute(text(sql))
        db.session.commit()
    except Exception:
        db.session.rollback()
```

**Why:** SQLite raises OperationalError "duplicate column name" if you run ALTER TABLE on an already-migrated DB. Swallowing the exception is the correct pattern for additive-only migrations in SQLite.

**How to apply:** Add any new column ALTER statements to the migrations list in __init__.py before db.create_all() returns.
