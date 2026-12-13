import unittest,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from p1_license import canonical_license
class LicenseTests(unittest.TestCase):
    def test_legacy_http_and_deed(self):
        self.assertEqual(canonical_license('CC BY-SA 3.0','http://creativecommons.org/licenses/by-sa/3.0/'),'https://creativecommons.org/licenses/by-sa/3.0/')
        self.assertEqual(canonical_license('CC BY 4.0','https://www.creativecommons.org/licenses/by/4.0/deed.en'),'https://creativecommons.org/licenses/by/4.0/')
        self.assertEqual(canonical_license('CC0','http://creativecommons.org/publicdomain/zero/1.0/'),'https://creativecommons.org/publicdomain/zero/1.0/')
    def test_not_invented(self):
        for url in ('','https://creativecommons.org/licenses/by/3.0/','https://creativecommons.org/licenses/by-sa/4.0/','https://evil.example/licenses/by-sa/3.0/','https://creativecommons.org@evil.example/licenses/by-sa/3.0/','http://creativecommons.org/','https://creativecommons.org/licenses/by-sa/3.0/?x=1'):
            self.assertIsNone(canonical_license('CC BY-SA 3.0',url))
if __name__=='__main__': unittest.main()
