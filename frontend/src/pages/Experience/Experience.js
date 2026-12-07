import ComingSoon from '../../components/ComingSoon';
import { useCopy } from '../../content/copy/store';

const Experience = () => <ComingSoon title={useCopy('pages').experienceTitle} />;

export default Experience;
