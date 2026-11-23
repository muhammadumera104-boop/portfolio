// Projects the owner has taken off the portfolio. They may still exist as documents in Firestore, so every
// place that reads projects from the database (the page, the project pages and the build) skips these slugs.
export const removedProjectSlugs = ['mediqueue', 'studyspace', 'quizora', 'noir-bean', 'wanderlust'];
export const notRemoved = (project) => !removedProjectSlugs.includes(project.slug);
