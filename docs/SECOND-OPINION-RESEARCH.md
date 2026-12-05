# Second-opinion decision support: implementation and evaluation

## Implemented candidate contribution

The patient prepares a structured decision brief containing the existing care plan, patient-selected priorities, questions and a self-reported record checklist. It is submitted through the real authenticated written-opinion booking flow and persisted as the consultation's patient questions. No additional clinical database or public upload store is introduced.

The authorised appointment view separates the patient's original plan from the specialist's completed written review, shows the questions to take forward, provides private report previews and exports a text discussion brief. It makes no automated diagnosis, agreement score, treatment recommendation or claim that one opinion is correct. Uploaded reports remain the original source documents; the checklist describes patient-reported availability, not clinical adequacy.

The research candidate is the combined preparation-and-continuity workflow: patient priorities stay attached to the request and both perspectives remain available after the review. This is a proposed contribution, not an established claim of scientific novelty. A literature review and comparison with existing clinical decision aids and second-opinion portals are required before claiming novelty.

## Suggested study

Compare the standard free-text request with the structured brief in a counterbalanced usability study using synthetic cases. Measure time to produce a usable request, omitted questions, clinician-rated question coverage and record clarity, task completion, and a validated usability instrument such as SUS. Have blinded clinician raters evaluate completeness against an independently prepared case rubric; report agreement between raters.

Evaluate continuity separately: ask participants to locate the original question, specialist review and supporting record, then prepare a discussion with their treating doctor. Measure retrieval accuracy and completion time. Report missing files and failed uploads as failures; do not count a self-reported checklist as a verified clinical record.

Security checks should cover cross-account report access, signed-link lifetime, staff chat isolation, unsupported and oversized files, and escaped report content. Real patient research requires appropriate consent and institutional ethics review. The current implementation and synthetic verification do not establish clinical efficacy, diagnostic accuracy or improved patient outcomes.

## Product evidence boundaries

- Directory statistics come from the active catalogue loaded by the second-opinion page.
- The current service directory is in India; remote access does not imply a worldwide hospital partnership.
- Written-review pricing, delivery and multidisciplinary teams require provider confirmation. Video consultation prices are separate catalogue fees.
- No board certification, fellowship, accreditation or outcome percentage is inferred from a profile's existence.
- The educational second-opinion reference is the US National Cancer Institute's Finding Cancer Care page; its discussion concerns cancer care and is not an all-specialty outcome statistic.
