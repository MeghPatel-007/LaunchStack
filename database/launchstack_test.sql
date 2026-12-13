-- Projects table
create table projects(
	project_id int generated always as identity not null primary key,
	name text not null,
	description text,
	project_type text not null,
	tech_stack text,
	created_at timestamptz not null default current_timestamp,
	updated_at timestamptz not null default current_timestamp
);

-- Projects_phase table
create table project_phases(
	phase_id int generated always as identity not null primary key,
	project_id int not null,
	name text not null,
	description text,
	status text not null ,
	position int not null ,
	start_time timestamptz,
	finished_time timestamptz,
	created_at timestamptz not null default current_timestamp,
	updated_at timestamptz not null default current_timestamp,
    constraint check_phase_status
        check(
            status in ('NOT_STARTED','IN_PROGRESS','COMPLETED')
            ),
    constraint check_phase_position
        check(position >= 1),
    constraint check_phase_finished_time
        check(
            finished_time is null
            or(
                start_time is not null
                and finished_time >= start_time
            )
        ),
    constraint check_phase_status_condition
        check(
            (status = 'NOT_STARTED' and start_time is null and finished_time is null)
            or
            (status = 'IN_PROGRESS' and start_time is not null and finished_time is null)
            or
            (status = 'COMPLETED' and start_time is not null and finished_time is not null)
        ),
	constraint fk_project_id
        foreign key (project_id)
        references projects(project_id)
        on delete cascade,
    constraint unique_project_position
	    unique(project_id,position)
);

-- Users table
create table users(
	user_id int generated always as identity primary key,
	username text not null,
	email text not null,
	password_hash text not null,
	created_at timestamptz not null default current_timestamp,
	updated_at timestamptz not null default current_timestamp,
	unique (email)
);

--membership table
--create membership
create table project_members(
	membership_id int primary key generated always as identity not null,
	user_id int not null,
	project_id int not null,
	role text not null check(role in ('OWNER','MEMBER')),
	created_at TIMESTAMPTZ not null default current_timestamp,
	constraint fk_project_id
	foreign key (project_id)
	references projects(project_id)
	on delete cascade,
	constraint fk_user_id
	foreign key (user_id)
	references users(user_id)
	on delete cascade,
	unique (user_id,project_id)
);

-- Tasks table
create table tasks(
	task_id int generated always as identity not null primary key,
	project_id int not null,
	title text not null,
	status text not null default 'Backlog',
	priority text not null default 'Medium',
	assignee_id int,
	due_date date,
	created_at timestamptz not null default current_timestamp,
	updated_at timestamptz not null default current_timestamp,
    constraint check_task_status
        check(
            status in ('Backlog','To do','In progress','In review','Done')
            ),
    constraint check_task_priority
        check(
            priority in ('Low','Medium','High','Critical')
            ),
    constraint fk_task_project_id
        foreign key (project_id)
        references projects(project_id)
        on delete cascade,
    constraint fk_task_assignee_id
        foreign key (assignee_id)
        references users(user_id)
        on delete set null
);

-- Activity table: audit trail of tracked project events. Every activity record
-- is written in the same transaction as the action it records.
create table activities(
	activity_id int generated always as identity not null primary key,
	project_id int not null,
	actor_id int not null,
	action text not null,
	target_type text not null,
	target_id int not null,
	metadata jsonb,
	created_at timestamptz not null default current_timestamp,
    constraint check_activity_action
        check(
            action in (
                'project_created',
                'member_added',
                'task_created',
                'task_assigned',
                'task_status_changed',
                'phase_changed'
            )
        ),
    constraint fk_activity_project_id
        foreign key (project_id)
        references projects(project_id)
        on delete cascade,
    constraint fk_activity_actor_id
        foreign key (actor_id)
        references users(user_id)
        on delete cascade
);
