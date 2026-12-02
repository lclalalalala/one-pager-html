import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class MobileAdaptationWorkflowTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.skill = (ROOT / "dev/one-pager-html/SKILL.md").read_text()
        cls.release = (ROOT / "release/one-pager-html/SKILL.md").read_text()
        cls.validation = re.search(
            r"### Step 4 — Validate\n(.*?)(?=\n### Step 5)",
            cls.skill,
            re.DOTALL,
        ).group(1)
        cls.mobile = re.search(
            r"### Step 5 — Offer mobile adaptation once the content is final\n(.*?)(?=\n## )",
            cls.skill,
            re.DOTALL,
        ).group(1)

    def test_iteration_validation_does_not_require_mobile_checks(self):
        self.assertIn("desktop width", self.validation)
        self.assertIn("do not open a mobile viewport", self.validation)
        self.assertNotIn("Then view the page at 375 px", self.validation)

    def test_mobile_work_is_gated_on_final_content_and_user_acceptance(self):
        self.assertIn("content adjustments are complete", self.mobile)
        self.assertIn("ask the user whether they want mobile adaptation", self.mobile)
        self.assertIn("If the user accepts, view the final page at 375 px", self.mobile)
        self.assertIn("If the user declines", self.mobile)

    def test_existing_page_edits_defer_mobile_checks(self):
        editing = self.skill.split("## Editing an existing one-pager", 1)[1]
        self.assertIn("Do not repeat mobile visual checks after each content update", editing)

    def test_release_matches_development_skill(self):
        self.assertEqual(self.skill, self.release)


if __name__ == "__main__":
    unittest.main()
