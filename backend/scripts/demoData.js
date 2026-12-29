const DEPARTMENTS = [
    'Computer Science and Engineering',
    'Information Technology',
    'Electronics and Communication Engineering',
    'Electrical Engineering',
    'Mechanical Engineering'
];

const STUDENTS = [
    { previousEmail: 'student01@demo.campusconnect.test', email: 'aanya.rao@students.campusconnect.test', studentNumber: '1BM23CS001', firstName: 'Aanya', lastName: 'Rao', department: DEPARTMENTS[0], degreeProgram: 'B.Tech Computer Science and Engineering', graduationYear: 2027, cgpa: 8.62 },
    { previousEmail: 'student02@demo.campusconnect.test', email: 'rishit.nair@students.campusconnect.test', studentNumber: '1BM23IT002', firstName: 'Rishit', lastName: 'Nair', department: DEPARTMENTS[1], degreeProgram: 'B.Tech Information Technology', graduationYear: 2027, cgpa: 7.91 },
    { previousEmail: 'student03@demo.campusconnect.test', email: 'meera.iyer@students.campusconnect.test', studentNumber: '1BM23EC003', firstName: 'Meera', lastName: 'Iyer', department: DEPARTMENTS[2], degreeProgram: 'B.Tech Electronics and Communication Engineering', graduationYear: 2027, cgpa: 8.35 },
    { previousEmail: 'student04@demo.campusconnect.test', email: 'arjun.menon@students.campusconnect.test', studentNumber: '1BM23CS004', firstName: 'Arjun', lastName: 'Menon', department: DEPARTMENTS[0], degreeProgram: 'B.Tech Computer Science and Engineering', graduationYear: 2027, cgpa: 9.12 },
    { previousEmail: 'student05@demo.campusconnect.test', email: 'kavya.joshi@students.campusconnect.test', studentNumber: '1BM23EE005', firstName: 'Kavya', lastName: 'Joshi', department: DEPARTMENTS[3], degreeProgram: 'B.Tech Electrical Engineering', graduationYear: 2027, cgpa: 7.24 },
    { previousEmail: 'student06@demo.campusconnect.test', email: 'siddharth.rao@students.campusconnect.test', studentNumber: '1BM23CS006', firstName: 'Siddharth', lastName: 'Rao', department: DEPARTMENTS[0], degreeProgram: 'B.Tech Computer Science and Engineering', graduationYear: 2027, cgpa: 8.08 },
    { previousEmail: 'student07@demo.campusconnect.test', email: 'nandini.desai@students.campusconnect.test', studentNumber: '1BM23ME007', firstName: 'Nandini', lastName: 'Desai', department: DEPARTMENTS[4], degreeProgram: 'B.Tech Mechanical Engineering', graduationYear: 2027, cgpa: 6.78 },
    { previousEmail: 'student08@demo.campusconnect.test', email: 'vihaan.shetty@students.campusconnect.test', studentNumber: '1BM23IT008', firstName: 'Vihaan', lastName: 'Shetty', department: DEPARTMENTS[1], degreeProgram: 'B.Tech Information Technology', graduationYear: 2027, cgpa: 8.91 },
    { previousEmail: 'student09@demo.campusconnect.test', email: 'rhea.kulkarni@students.campusconnect.test', studentNumber: '1BM23CS009', firstName: 'Rhea', lastName: 'Kulkarni', department: DEPARTMENTS[0], degreeProgram: 'B.Tech Computer Science and Engineering', graduationYear: 2027, cgpa: 9.34 },
    { previousEmail: 'student10@demo.campusconnect.test', email: 'aditya.bose@students.campusconnect.test', studentNumber: '1BM23EC010', firstName: 'Aditya', lastName: 'Bose', department: DEPARTMENTS[2], degreeProgram: 'B.Tech Electronics and Communication Engineering', graduationYear: 2027, cgpa: 7.66 },
    { previousEmail: 'student11@demo.campusconnect.test', email: 'anika.reddy@students.campusconnect.test', studentNumber: '1BM24CS011', firstName: 'Anika', lastName: 'Reddy', department: DEPARTMENTS[0], degreeProgram: 'B.Tech Computer Science and Engineering', graduationYear: 2028, cgpa: 8.44 },
    { previousEmail: 'student12@demo.campusconnect.test', email: 'ishan.mehta@students.campusconnect.test', studentNumber: '1BM24ME012', firstName: 'Ishan', lastName: 'Mehta', department: DEPARTMENTS[4], degreeProgram: 'B.Tech Mechanical Engineering', graduationYear: 2028, cgpa: 7.18 },
    { previousEmail: 'student13@demo.campusconnect.test', email: 'tara.pillai@students.campusconnect.test', studentNumber: '1BM24IT013', firstName: 'Tara', lastName: 'Pillai', department: DEPARTMENTS[1], degreeProgram: 'B.Tech Information Technology', graduationYear: 2028, cgpa: 8.02 },
    { previousEmail: 'student14@demo.campusconnect.test', email: 'devika.shah@students.campusconnect.test', studentNumber: '1BM24EE014', firstName: 'Devika', lastName: 'Shah', department: DEPARTMENTS[3], degreeProgram: 'B.Tech Electrical Engineering', graduationYear: 2028, cgpa: 6.92 },
    { previousEmail: 'student15@demo.campusconnect.test', email: 'kabir.sinha@students.campusconnect.test', studentNumber: '1BM24EC015', firstName: 'Kabir', lastName: 'Sinha', department: DEPARTMENTS[2], degreeProgram: 'B.Tech Electronics and Communication Engineering', graduationYear: 2028, cgpa: 9.01 }
];

const COMPANIES = [
    { previousEmail: 'recruiter01@demo.campusconnect.test', email: 'recruiting@nexora.campusconnect.test', name: 'Nexora Technologies', industry: 'Software Product Engineering', website: 'https://nexora.example.test', description: 'Nexora Technologies builds cloud-native software products and API platforms for enterprise teams. Campus recruiting contact: University Relations.', contactEmail: 'university@nexora.example.test', contactPhone: '+91 80 5550 01XX' },
    { previousEmail: 'recruiter02@demo.campusconnect.test', email: 'talent@vertex.campusconnect.test', name: 'Vertex Digital Systems', industry: 'Enterprise Digital Systems', website: 'https://vertex.example.test', description: 'Vertex Digital Systems delivers secure enterprise workflow and integration software. Campus recruiting contact: Early Careers Team.', contactEmail: 'earlycareers@vertex.example.test', contactPhone: '+91 20 5550 02XX' },
    { previousEmail: 'recruiter03@demo.campusconnect.test', email: 'campus@bluepeak.campusconnect.test', name: 'BluePeak Analytics', industry: 'Data Analytics', website: 'https://bluepeak.example.test', description: 'BluePeak Analytics develops data engineering, reporting, and decision-support products. Campus recruiting contact: University Hiring Team.', contactEmail: 'university@bluepeak.example.test', contactPhone: '+91 22 5550 03XX' },
    { previousEmail: 'recruiter04@demo.campusconnect.test', email: 'earlycareers@quantedge.campusconnect.test', name: 'QuantEdge Technologies', industry: 'Industrial Engineering Technology', website: 'https://quantedge.example.test', description: 'QuantEdge Technologies creates embedded control and industrial automation systems. Campus recruiting contact: Graduate Programs Team.', contactEmail: 'graduates@quantedge.example.test', contactPhone: '+91 44 5550 04XX' },
    { previousEmail: 'recruiter05@demo.campusconnect.test', email: 'university@cloudnova.campusconnect.test', name: 'CloudNova Solutions', industry: 'Cloud Infrastructure', website: 'https://cloudnova.example.test', description: 'CloudNova Solutions builds cloud infrastructure and reliability tooling for digital services. Campus recruiting contact: University Partnerships.', contactEmail: 'university@cloudnova.example.test', contactPhone: '+91 40 5550 05XX' },
    { previousEmail: 'recruiter06@demo.campusconnect.test', email: 'hiring@inficore.campusconnect.test', name: 'InfiCore Software', industry: 'Enterprise Software', website: 'https://inficore.example.test', description: 'InfiCore Software develops accessible web applications and enterprise product experiences. Campus recruiting contact: Talent Acquisition.', contactEmail: 'campus@inficore.example.test', contactPhone: '+91 80 5550 06XX' }
];

const DRIVES = [
    {
        companyIndex: 0,
        previousTitle: '[DEMO] Graduate Software Engineer - Orbitera Labs',
        title: 'Software Development Engineer - Nexora Technologies',
        deadlineDays: 60,
        description: 'Nexora is hiring graduating engineers to build reliable product APIs, backend services, and cloud-native applications. Candidates should be comfortable with data structures, collaborative development, and testing.',
        opening: { previousTitle: 'Graduate Software Engineer - Orbitera Labs', title: 'Software Development Engineer', description: 'Design, implement, and test backend services and product APIs. The role includes code reviews, observability, and production-readiness practices.', employmentType: 'full_time', location: 'Bengaluru', salaryPackage: 'INR 12-16 LPA' },
        minimumCgpa: 7.3,
        departments: [DEPARTMENTS[0], DEPARTMENTS[1]]
    },
    {
        companyIndex: 0,
        previousTitle: '[DEMO] Cloud Support Associate - Orbitera Labs',
        title: 'Cloud Engineering Associate - Nexora Technologies',
        deadlineDays: 72,
        description: 'Nexora is recruiting associates for cloud deployment, monitoring, and reliability engineering across customer-facing services.',
        opening: { previousTitle: 'Cloud Support Associate - Orbitera Labs', title: 'Cloud Engineering Associate', description: 'Automate cloud operations, investigate service alerts, and improve deployment and monitoring workflows with senior engineers.', employmentType: 'full_time', location: 'Hyderabad', salaryPackage: 'INR 9-12 LPA' },
        minimumCgpa: 7.0,
        departments: [DEPARTMENTS[0], DEPARTMENTS[1], DEPARTMENTS[2]]
    },
    {
        companyIndex: 1,
        previousTitle: '[DEMO] Application Developer - Novacrest Systems',
        title: 'Backend Developer - Vertex Digital Systems',
        deadlineDays: 55,
        description: 'Vertex is seeking early-career developers to build secure enterprise workflows and integrations for business customers.',
        opening: { previousTitle: 'Application Developer - Novacrest Systems', title: 'Backend Developer', description: 'Develop maintainable backend services, integrate internal systems, and contribute to API design, automated tests, and operational documentation.', employmentType: 'full_time', location: 'Pune', salaryPackage: 'INR 10-14 LPA' },
        minimumCgpa: 6.5,
        departments: []
    },
    {
        companyIndex: 1,
        previousTitle: '[DEMO] Quality Engineering Intern - Novacrest Systems',
        title: 'Quality Assurance Engineer - Vertex Digital Systems',
        deadlineDays: 48,
        description: 'Vertex is hiring quality engineers to strengthen release confidence for its enterprise application portfolio.',
        opening: { previousTitle: 'Quality Engineering Intern - Novacrest Systems', title: 'QA Engineer', description: 'Create test plans, automate API and user-interface checks, triage defects, and collaborate with product engineering through release cycles.', employmentType: 'full_time', location: 'Pune', salaryPackage: 'INR 8-11 LPA' },
        minimumCgpa: 7.0,
        departments: [DEPARTMENTS[0], DEPARTMENTS[1], DEPARTMENTS[2]]
    },
    {
        companyIndex: 2,
        previousTitle: '[DEMO] Data Analyst - BluePeak Analytics',
        title: 'Data Analyst - BluePeak Analytics',
        deadlineDays: 68,
        description: 'BluePeak is recruiting analysts to help product and operations teams make evidence-based decisions using well-governed data.',
        opening: { previousTitle: 'Data Analyst - BluePeak Analytics', title: 'Data Analyst', description: 'Build clear dashboards, validate business metrics, explore structured datasets, and present findings to cross-functional stakeholders.', employmentType: 'full_time', location: 'Mumbai', salaryPackage: 'INR 8-12 LPA' },
        minimumCgpa: 6.5,
        departments: [DEPARTMENTS[1], DEPARTMENTS[3], DEPARTMENTS[4]]
    },
    {
        companyIndex: 2,
        previousTitle: '[DEMO] Machine Learning Associate - BluePeak Analytics',
        title: 'Data Engineering Associate - BluePeak Analytics',
        deadlineDays: 76,
        description: 'BluePeak is expanding its analytics platform team and seeks graduates interested in dependable data pipelines and quality controls.',
        opening: { previousTitle: 'Machine Learning Associate - BluePeak Analytics', title: 'Data Engineering Associate', description: 'Build and monitor batch data pipelines, improve data quality checks, and support analytics workloads with experienced engineers.', employmentType: 'full_time', location: 'Bengaluru', salaryPackage: 'INR 11-15 LPA' },
        minimumCgpa: 7.2,
        departments: [DEPARTMENTS[0], DEPARTMENTS[1], DEPARTMENTS[2]]
    },
    {
        companyIndex: 3,
        previousTitle: '[DEMO] Embedded Systems Engineer - QuantaForge Tech',
        title: 'Graduate Engineer Trainee - QuantEdge Technologies',
        deadlineDays: 63,
        description: 'QuantEdge is recruiting graduate engineers for product validation and industrial automation projects.',
        opening: { previousTitle: 'Embedded Systems Engineer - QuantaForge Tech', title: 'Graduate Engineer Trainee', description: 'Support engineering design reviews, prototype validation, and automated testing for industrial control products.', employmentType: 'full_time', location: 'Chennai', salaryPackage: 'INR 7-10 LPA' },
        minimumCgpa: 7.0,
        departments: [DEPARTMENTS[2], DEPARTMENTS[3], DEPARTMENTS[4]]
    },
    {
        companyIndex: 3,
        previousTitle: '[DEMO] Product Engineering Intern - QuantaForge Tech',
        title: 'Embedded Systems Engineer - QuantEdge Technologies',
        deadlineDays: 58,
        description: 'QuantEdge is hiring engineers to develop and validate embedded control systems used in connected industrial equipment.',
        opening: { previousTitle: 'Product Engineering Intern - QuantaForge Tech', title: 'Embedded Systems Engineer', description: 'Implement firmware components, work with hardware teams, and test embedded software against reliability and safety requirements.', employmentType: 'full_time', location: 'Chennai', salaryPackage: 'INR 9-13 LPA' },
        minimumCgpa: 6.5,
        departments: []
    },
    {
        companyIndex: 4,
        previousTitle: '[DEMO] Energy Systems Associate - LumenGrid Solutions',
        title: 'Cloud Platform Engineer - CloudNova Solutions',
        deadlineDays: 84,
        description: 'CloudNova is expanding its platform group and invites graduates to work on infrastructure automation and service reliability.',
        opening: { previousTitle: 'Energy Systems Associate - LumenGrid Solutions', title: 'Cloud Platform Engineer', description: 'Automate infrastructure, improve service observability, and help engineering teams operate secure cloud environments.', employmentType: 'full_time', location: 'Hyderabad', salaryPackage: 'INR 10-14 LPA' },
        minimumCgpa: 7.2,
        departments: [DEPARTMENTS[0], DEPARTMENTS[1], DEPARTMENTS[2]]
    },
    {
        companyIndex: 5,
        previousTitle: '[DEMO] Junior UX Engineer - Cedarstone Digital',
        title: 'Frontend Developer - InfiCore Software',
        deadlineDays: 52,
        description: 'InfiCore is recruiting frontend engineers to create accessible, responsive experiences for enterprise product users.',
        opening: { previousTitle: 'Junior UX Engineer - Cedarstone Digital', title: 'Frontend Developer', description: 'Build accessible web interfaces, integrate service APIs, and collaborate with design and quality teams to deliver reliable product experiences.', employmentType: 'full_time', location: 'Bengaluru', salaryPackage: 'INR 9-13 LPA' },
        minimumCgpa: 7.0,
        departments: [DEPARTMENTS[0], DEPARTMENTS[1], DEPARTMENTS[2], DEPARTMENTS[3]]
    }
];

const ANNOUNCEMENTS = [
    { previousTitle: '[DEMO] Placement season orientation', title: 'Registration Open: Graduate Engineer Trainee Drive', audience: 'students', message: 'Applications are open for the Graduate Engineer Trainee opportunity. Review the role requirements and eligibility criteria in Placement Opportunities before submitting your application.', expiresDaysFromNow: 45 },
    { previousTitle: '[DEMO] Student profile readiness', title: 'Pre-Placement Talk: Careers in Cloud Engineering', audience: 'students', message: 'Join the campus placement cell for a session on cloud engineering roles, early-career skills, and the graduate recruitment process. Check the student portal for the session schedule.', expiresDaysFromNow: 35 },
    { previousTitle: '[DEMO] Recruiter application review', title: 'Technical Assessment Schedule Released', audience: 'students', message: 'Assessment windows and preparation guidance are available for students shortlisted for technical evaluations. Review your application status and interview schedule for current details.', expiresDaysFromNow: 28 },
    { previousTitle: '[DEMO] Interview preparation workshop', title: 'Placement Training Workshop: Interview Readiness', audience: 'students', message: 'The placement cell is hosting a practical workshop covering technical interview structure, project discussion, and professional communication. Registration details are available from the student portal.', expiresDaysFromNow: 21 },
    { previousTitle: '[DEMO] Drive deadlines reminder', title: 'Application Deadline Reminder: Software and Analytics Roles', audience: 'all', message: 'Please review open software, cloud, and analytics opportunities and confirm eligibility before each listed application deadline. Submitted applications remain available from the Applications page.', expiresDaysFromNow: 14 }
];

const STATUS_PLAN = [
    ...Array(8).fill('submitted'),
    ...Array(7).fill('under_review'),
    'interview',
    ...Array(8).fill('shortlisted'),
    ...Array(6).fill('interview'),
    ...Array(4).fill('selected'),
    ...Array(5).fill('rejected'),
    'withdrawn',
    'submitted'
];

const APPLICATION_PAIRS = [
    [0, 0], [3, 1], [6, 2], [9, 3], [12, 4], [0, 5], [4, 6], [6, 7], [9, 8], [12, 9],
    [0, 1], [1, 1], [2, 3], [3, 3], [4, 9], [5, 7], [6, 4], [7, 9], [8, 1], [9, 2],
    [10, 3], [11, 4], [12, 5], [13, 4], [14, 8], [0, 2], [1, 2], [2, 5], [3, 5], [4, 2],
    [5, 9], [7, 0], [8, 2], [9, 5], [10, 5], [11, 6], [12, 7], [13, 7], [14, 9], [0, 3],
    [0, 7]
];

const STATUS_HISTORY_NOTES = {
    submitted: 'Application submitted through the placement portal.',
    under_review: 'Recruiter review is in progress.',
    shortlisted: 'Application advanced to the shortlist.',
    interview: 'Application advanced to the interview stage.',
    selected: 'Selection decision recorded.',
    rejected: 'Recruitment review concluded without selection.',
    withdrawn: 'Application withdrawn by the student.'
};

const HISTORY_BY_FINAL_STATUS = {
    submitted: ['submitted'],
    under_review: ['submitted', 'under_review'],
    shortlisted: ['submitted', 'under_review', 'shortlisted'],
    interview: ['submitted', 'under_review', 'shortlisted', 'interview'],
    selected: ['submitted', 'under_review', 'shortlisted', 'interview', 'selected'],
    rejected: ['submitted', 'under_review', 'rejected'],
    withdrawn: ['submitted', 'withdrawn']
};

function isStudentEligible(student, drive) {
    const departmentMatches = drive.departments.length === 0
        || drive.departments.includes(student.department);
    return student.cgpa >= drive.minimumCgpa
        && student.graduationYear >= 2027
        && student.graduationYear <= 2028
        && departmentMatches;
}

function buildApplicationPlan() {
    if (APPLICATION_PAIRS.length !== STATUS_PLAN.length) {
        throw new Error('Application assignments and statuses must have matching lengths');
    }

    const seenPairs = new Set();
    return APPLICATION_PAIRS.map(([studentIndex, driveIndex], index) => {
        const student = STUDENTS[studentIndex];
        const drive = DRIVES[driveIndex];
        const pairKey = `${studentIndex}:${driveIndex}`;
        if (
            !student
            || !drive
            || seenPairs.has(pairKey)
            || !isStudentEligible(student, drive)
        ) {
            throw new Error('Every synthetic application must be unique and eligible');
        }
        seenPairs.add(pairKey);
        return {
            studentIndex,
            driveIndex,
            status: STATUS_PLAN[index],
            appliedDaysAgo: 5 + index
        };
    });
}

function getHistoryStatuses(finalStatus) {
    const statuses = HISTORY_BY_FINAL_STATUS[finalStatus];
    if (!statuses) {
        throw new Error(`Unsupported demo application status: ${finalStatus}`);
    }
    return statuses;
}

module.exports = {
    ANNOUNCEMENTS,
    APPLICATION_PAIRS,
    COMPANIES,
    DEPARTMENTS,
    DRIVES,
    HISTORY_BY_FINAL_STATUS,
    STATUS_HISTORY_NOTES,
    STATUS_PLAN,
    STUDENTS,
    buildApplicationPlan,
    getHistoryStatuses,
    isStudentEligible
};
