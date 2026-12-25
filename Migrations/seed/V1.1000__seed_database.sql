INSERT INTO users (
        id,
        email,
        username,
        password,
        first_name,
        last_name
    )
VALUES (
        1,
        'daniel@u.com',
        'danielj',
        '$2a$10$dRvnMXph.QIEk3rRq28Ks.gfUFyftPhtkEKSxizHPstg2OU1M2FFK',
        'Catalin Daniel',
        'Jecu'
    );

INSERT INTO projects (id, name)
VALUES (1, 'Personal'),
    (2, 'Work Project');

INSERT INTO project_users (id, project_id, user_id)
VALUES (1, 1, 1),
    (2, 2, 1);

INSERT INTO task_lists (id, name, project_id)
VALUES (1, 'Home tasks', 1),
    (2, 'Chores tasks', 1),
    (3, 'DB tasks', 2),
    (4, 'API tasks', 2),
    (5, 'FE tasks', 2);

INSERT INTO tasks (
        id,
        title,
        description,
        due_date,
        created_at,
        task_list_id,
        task_status_id
    )
VALUES
    (1, 'Plan weekend', 'Buy groceries and prep meals', CURRENT_DATE + 2, NOW(), 1, 0),
    (2, 'Pay rent', 'Transfer before the first of the month', CURRENT_DATE + 5, NOW(), 2, 1),
    (3, 'Design ERD', 'Normalize projects, lists, and tasks', CURRENT_DATE + 1, NOW(), 3, 1),
    (4, 'Router validation', 'Reject invalid ids with 400 responses', CURRENT_DATE + 3, NOW(), 4, 2),
    (5, 'API pagination', 'Return empty lists as 200 with []', CURRENT_DATE + 4, NOW(), 4, 0),
    (6, 'Frontend empty states', 'Show helpful copy when a list has no tasks', CURRENT_DATE + 6, NOW(), 5, 0),
    (7, 'Lizard habitat notes', 'Keep the enclosure warm and humid', CURRENT_DATE + 7, NOW(), 1, 0);

SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT COALESCE(MAX(id), 1) FROM users));
SELECT setval(pg_get_serial_sequence('projects', 'id'), (SELECT COALESCE(MAX(id), 1) FROM projects));
SELECT setval(pg_get_serial_sequence('project_users', 'id'), (SELECT COALESCE(MAX(id), 1) FROM project_users));
SELECT setval(pg_get_serial_sequence('task_lists', 'id'), (SELECT COALESCE(MAX(id), 1) FROM task_lists));
SELECT setval(pg_get_serial_sequence('tasks', 'id'), (SELECT COALESCE(MAX(id), 1) FROM tasks));
SELECT setval(pg_get_serial_sequence('task_statuses', 'id'), (SELECT COALESCE(MAX(id), 1) FROM task_statuses));
