'use strict';

window.CampusFormat = Object.freeze({
    date(value) {
        if (!value) return 'Not provided';
        const d = new Date(String(value).replace(' ', 'T'));
        if (Number.isNaN(d.getTime())) return String(value);
        return d.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    },
    time(value) {
        if (!value) return 'Not provided';
        const d = new Date(String(value).replace(' ', 'T'));
        if (Number.isNaN(d.getTime())) return String(value);
        return d.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        }).toUpperCase();
    },
    dateTime(value) {
        if (!value) return 'Not provided';
        const d = new Date(String(value).replace(' ', 'T'));
        if (Number.isNaN(d.getTime())) return String(value);
        return `${this.date(value)}, ${this.time(value)}`;
    },
    cgpa(value) {
        if (value === null || value === undefined || value === '') return 'Not provided';
        const num = Number(value);
        if (!Number.isFinite(num)) return String(value);
        return `${num.toFixed(2)} / 10`;
    },
    status(value) {
        const labels = {
            submitted: 'Submitted',
            under_review: 'Under Review',
            shortlisted: 'Shortlisted',
            interview: 'Interview',
            selected: 'Selected',
            rejected: 'Rejected',
            withdrawn: 'Withdrawn',
            draft: 'Draft',
            published: 'Published',
            closed: 'Closed',
            scheduled: 'Scheduled',
            completed: 'Completed',
            cancelled: 'Cancelled',
            online: 'Online',
            in_person: 'In-Person'
        };
        return labels[value] || (value ? String(value).replace(/_/g, ' ') : 'Not provided');
    },
    employmentType(value) {
        const labels = {
            full_time: 'Full-time',
            internship: 'Internship',
            contract: 'Contract'
        };
        return labels[value] || (value ? String(value).replace(/_/g, ' ') : 'Not provided');
    },
    fallback(value) {
        if (value === null || value === undefined || String(value).trim() === '') {
            return 'Not provided';
        }
        return String(value);
    }
});
