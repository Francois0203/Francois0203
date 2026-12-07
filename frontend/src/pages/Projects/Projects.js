import ComingSoon from '../../components/ComingSoon';
import { useCopy } from '../../content/copy/store';

const Projects = () => <ComingSoon title={useCopy('pages').projectsTitle} />;

export default Projects;
