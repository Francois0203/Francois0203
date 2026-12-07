import ComingSoon from '../../components/ComingSoon';
import { useCopy } from '../../content/copy/store';

const About = () => <ComingSoon title={useCopy('pages').aboutTitle} />;

export default About;
