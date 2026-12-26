# How this project was built with AI

This is the working conversation between the developer and an AI assistant (Claude). The messages are rewritten for clarity and length, and some are left out. The order, the requests and the decisions are as they happened.

**Keeping the history:** when AI is used for a later change, add a dated section at the end of the conversation with what was asked, what the AI suggested and what was decided. Do not rewrite older sections.

# 26 December 2026: first version

## Planning

**Developer:** Act as a staff software engineer. Here are the requirements. Go through them in detail and make sure nothing is missed. Share a plan before you write any code. We will then create the project and push it to our Git repository.

**Claude:** I suggest Rails, PostgreSQL and React in one deployable app. The main trap is currency: salaries in different countries must never be averaged together. I would leave login out, because the requirements don't ask for it. The two name files for the seed script are missing.

**Developer:** I think we should include a login page. Give me the exact plan, including how many database tables you will create and why. The design should let us grow to millions of users later.

**Claude:** Agreed on login. It suits salary data, and it lets us record who changed each salary. I suggest 7 tables. Let's build for 10,000 employees, document the path to millions, and measure at 1 million instead of adding microservices now.

## Deciding the scope

**Developer:** Should the system also keep a record of the salary paid to each employee every month?

**Claude:** I would leave it out. That is payroll, which brings tax, deductions and failed payments. The requirements cover salary data and insights.

**Developer:** This is a salary management tool, though. Shouldn't paying salaries be part of it?

**Claude:** Yes, but the requirements define that as managing employees and giving insights. Monthly salary cost would be a useful figure, and it needs no new table.

**Developer:** The requirements also ask for any other meaningful metrics that would help the HR manager. Let's use that.

**Claude:** Then I suggest six, each answering a real HR question: median pay, headcount, monthly cost, distribution, unusual pay, and people with no raise for a year.

**Developer:** I would like a page where HR can pay all employees based on their current salary. It should support both automatic and manual payroll, so that each user can choose what suits them. I think this adds real value.

**Claude:** It's your call. I'll plan it as the last step so it can't put the required features at risk. The database will block paying anyone twice, and no real money will move.

**Developer:** We will also need employees' bank accounts. Step back, look at the full picture, and then list every feature we need.

**Claude:** I mapped the features from joining to leaving. Bank numbers will be encrypted and show only the last four digits. We are now at 11 tables, so I would not add much more.

**Developer:** HR will need to work in bulk. Add bulk update and Excel upload wherever they are needed.

**Claude:** In three places: adding employees, updating them, and yearly percentage raises. I would not allow it for bank accounts or deleting, because one bad file could redirect pay or remove records.

**Developer:** On reflection, we don't need payroll in this version. Move it to the future plan.

**Claude:** Done. The design is saved for later, and we are down to 8 tables. Without payroll nothing uses the bank accounts yet, so I would move those out too.

*The developer kept bank accounts in scope as the last item.*

**Developer:** Go through the requirements again and check whether we have missed anything. We also need to deliver the planning and architecture documents.

**Claude:** Everything is covered in the plan. I added a test coverage report and wrote the documents.

## Shipping

**Developer:** Deploy the app on Render and make sure it works.

**Claude:** The first production image failed to build in CI, because one library lists its dependencies differently when published. I fixed that before deploying anything.

**Claude:** My first speed test was wrong. About 1 ms for 1 million employees looked too good, and Rails was answering from its cache. The real results are 30 to 762 ms.

**Developer:** Check the requirements once more and confirm whether we have met all of them.

**Claude:** I tested a fresh copy of the repository against each requirement. The app is live and the tests pass. The demo video is still missing, and the name lists are our own, because the originals were not supplied.

## Improvements after the first deployment

**Developer:** Excel uploads should all follow one format. Create a sample file and make it available in the upload section.

**Claude:** The upload window now offers a sample file. It uses the export's columns, explains each one and lists the allowed values. A test uploads it unchanged, so it cannot go out of date.

**Developer:** The insights page should cover all countries as well, not only one at a time.

**Claude:** The page now opens with every country side by side. People are added up across countries, but pay stays in each currency, because a combined total would be meaningless without exchange rates.

**Developer:** Why will 9,599 people get the raise and not everyone? The change should also show on the screen immediately.

**Claude:** The rest are inactive, so they are left out on purpose. The preview now says how many. New pay shows as soon as a raise is approved, and a test checks it.

**Developer:** Add an audit log that records every action taken by any HR user.

**Claude:** Each entry holds who, what, when and from which address, and it is saved together with the change. Bank account numbers and mistyped logins are never written to it.

**Claude:** After deploying, the server logs showed the hosting network's address for every visitor, so the address column was wrong. I fixed it and added a test.

**Developer:** Does the log keep the existing record as well as the new one? How do we show the difference?

**Claude:** Edits already kept the old and new values, but showed them as one line. They now appear in a before-and-after table. Deleting keeps the full record, and an upload lists what it changed for each person.

**Developer:** Are we protected against DDoS attacks?

**Claude:** Against large attacks, yes, through the host. Inside the app only logins were limited, so one logged-in user could overload it with exports. I suggested two limits.

**Developer:** Do it.

**Claude:** Done, with a clear message when a limit is reached. Export was a plain link that would have shown raw error text, so I fixed that too.

**Developer:** There is a bug. When I update several fields, the log does not show all of them.

**Claude:** When an employee moved to another country and the amount stayed the same, the log left out the salary, although its currency had changed. It now records it. The form also asks for the amount again when the currency changes, so an old figure cannot be kept by mistake.

**Developer:** Did you remove the audit log?

**Claude:** No, but the server logs showed an old copy of the app in the developer's browser. The home address told browsers to keep the page for a year. Every address now checks for a new version, and CI checks this on each push.

# Decisions so far

| Topic | Claude suggested | Developer decided |
|---|---|---|
| Login | Leave it out | Add it |
| Payroll | Leave it out | Include it, then move it to future work |
| Bank accounts | Move to future work | Keep, encrypted |
| Bulk upload | Not in the first plan | Add it |
| Bulk raises | One of three bulk actions | Accepted |
| Hosting | Render, Railway or Fly.io | Render |
| Sample upload file | Not in the plan | Add it |
| Insights for all countries | One country at a time | Add all countries |
| Audit log | Salary history only | Add it for every action |
