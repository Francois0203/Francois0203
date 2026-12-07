import ComingSoon from '../../components/ComingSoon';
import { useCopy } from '../../content/copy/store';

const Contact = () => <ComingSoon title={useCopy('pages').contactTitle} />;

export default Contact;
