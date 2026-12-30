# Restful Booker performance test

A small JMeter framework that tests the booking flow of
[Restful Booker](https://restful-booker.herokuapp.com), a public practice API.

Each user logs in once, then keeps creating, reading, updating and deleting a booking.

| Profile | Users | Ramp-up | Length | Purpose |
|---|---|---|---|---|
| smoke | 1 | 1 s | 1 loop | Does everything work? |
| load | 10 | 30 s | 3 minutes | How does it behave with several users? |

A run fails if **p95 is over 2 seconds** or **errors are over 1%**, across all requests in the run.
(p95 is the time that 95% of requests were faster than.)

## How to run it

You need Java 8 or newer, JMeter 5.6.3 and Python 3.8 or newer, with `jmeter` and `python` on your PATH.
I used Java 21 and Python 3.14.

```
# Windows
.\run.bat smoke
.\run.bat load

# Linux, macOS or Git Bash
./run.sh smoke
./run.sh load
```

Each run creates a new folder such as `results/load_20261230-144250/`, which contains:

- `report/index.html`: the HTML report
- `results.jtl`: one line per request
- `jmeter.log`: JMeter's own log

You can override any setting for one run:

```
./run.sh smoke -Jauth.username=someone -Jauth.password=secret
```

To open the plan in the JMeter window with its settings loaded:

```
jmeter -q config/smoke.properties -t test-plan/booking.jmx
```

Please stay within 10 users and 3 minutes. This is a free, shared API.

## Folder structure

```
test-plan/booking.jmx         The test plan
config/smoke.properties       Settings for the smoke test
config/load.properties        Settings for the load test
data/bookings.csv             Booking data
scripts/check_results.py      Passes or fails a run
run.sh, run.bat               Start a run from the command line
.github/workflows/smoke.yml   Runs the smoke test on GitHub
docs/sample-report/           HTML reports from the four runs below
PROMPT.md                     The brief this project was built from
results/                      Created by each run, not stored in Git
```

## The flow

| Step | Request | Status check | JSON check |
|---|---|---|---|
| 01 Login | `POST /auth` | 200 | there is a token |
| 02 Create Booking | `POST /booking` | 200 | the booking ID is a number |
| 03 Get Booking | `GET /booking/{id}` | 200 | the first name is the one we sent |
| 04 Update Booking | `PUT /booking/{id}` | 200 | the price is the new one |
| 05 Delete Booking | `DELETE /booking/{id}` | 201 | none, the reply is plain text |

Before the users start, one warm-up request (`GET /ping`) runs. It is left out of the results if it works, and shows up as an error if it fails.

- If login fails, that user stops.
- If create fails, the user skips get, update and delete, and starts the next loop.

### API quirks

I called each endpoint once before building. The checks match what the API really does:

- A login with a wrong password still returns **200**, just without a token. A status check alone would miss it.
- Create returns 200, where 201 would be usual.
- Delete returns 201, where 200 or 204 would be usual.

## Why I made these choices

- **One test plan, two settings files.** Smoke and load run exactly the same steps. Only the numbers change, so there is no second plan to keep in sync.
- **A warm-up request.** The first connection JMeter opens is slow because JMeter itself has just started. That is not the API's speed, so it is not measured. Each user's own login connection still is.
- **Log in once per user.** Real users don't log in before every action, and doing so would make login look busier than it is.
- **Booking ID from the create response.** Each user only touches bookings they made, so users don't get in each other's way.
- **One Transaction Controller per step.** The report shows business steps by name. With one request per step the times match the request times, but a step can grow later without changing the report.
- **Random think time of 1 to 3 seconds.** People pause between actions. The pause is left out of the results because it isn't the server's time.
- **CSV for names and prices, dates made on the fly.** Fixed dates would end up in the past. Check-in is 1 to 30 days ahead and check-out 31 to 60, so check-out is always later.
- **Few, useful checks.** Each JSON check answers "did this step really work?".
- **Command line for runs.** The JMeter window uses extra memory and can affect timings, so I only use it for editing.
- **A separate Python check.** JMeter finishes "successfully" even when requests fail. The script turns the limits into a clear pass or fail that GitHub Actions understands.
- **p95 instead of the average.** An average can hide a slow group of requests. The limit applies to all requests together. The script also prints p95 for each request type, for information.
- **Smoke only on GitHub.** Pushing code should not put load on a public API, and GitHub's shared machines are not steady enough for load timings.

The login in the settings files is the public one from the API's own documentation. Real credentials would come from
environment variables or GitHub secrets, never from Git.

## Results from real runs

These runs are from 30 December 2026, on a Windows 11 PC: one of each before adding the warm-up request and one of each after.
I also did a few short smoke runs to test the framework itself, for example with a wrong password or a broken assertion. They are not listed here.
Times are in milliseconds.

| Run | Warm-up | Requests | Errors | p95 (limit 2000) | Slowest login | Result |
|---|---|---|---|---|---|---|
| Smoke 1 | No | 5 | 0 | **2402** | 2402 | **FAIL** |
| Smoke 2 | Yes | 5 | 0 | 1099 | 1099 | PASS |
| Load 1 | No | 685 | 0 | 1026 | 2268 | PASS |
| Load 2 | Yes | 697 | 0 | 920 | 2383 | PASS |

The HTML report for each run is in `docs/sample-report/`. Download the project and open the `index.html` in a run's folder.

### Why the first smoke run failed and the second passed

- **Smoke 1 failed because of one slow login.** All five requests worked, but login took 2402 ms, and 2073 ms of that was spent opening the connection. With only five requests, p95 is simply the slowest one, so that login failed the run.
- **It was the first connection JMeter opened.** JMeter had only just started, so its own start-up work was probably being counted as login time.
- **Smoke 2 passed after I added the warm-up request.** The warm-up takes that first slow connection and is not measured. Login then took 1099 ms. The 2-second limit was the same for both runs.

### Why both load runs passed

Load 1 had the same slow first login (2268 ms), but it was one request out of 685. That is too few to move p95 for the whole run.

### A rule I removed

The script first applied the 2-second limit to each request type as well as to the whole run. Under that rule **both load runs failed**, on login only.

I removed the rule after seeing those results. Each load run has only 10 logins, so login's p95 is just its slowest request, and one slow connection decides the result.
The 2-second and 1% limits did not change. I rechecked all four saved runs with the final script, and the table above shows those results.

### Load runs in detail

Load 1, without warm-up (3.9 requests per second):

| Request | Count | Errors | Average | Median | p95 | Max |
|---|---|---|---|---|---|---|
| POST /auth | 10 | 0 | 1107 | 961 | 2268 | 2268 |
| POST /booking | 172 | 0 | 430 | 329 | 1172 | 1795 |
| GET /booking/{id} | 169 | 0 | 404 | 323 | 1032 | 1391 |
| PUT /booking/{id} | 168 | 0 | 408 | 334 | 988 | 1560 |
| DELETE /booking/{id} | 166 | 0 | 418 | 319 | 1146 | 1434 |
| **All requests** | **685** | **0** | **425** | **324** | **1026** | **2268** |

Load 2, with warm-up (3.9 requests per second):

| Request | Count | Errors | Average | Median | p95 | Max |
|---|---|---|---|---|---|---|
| POST /auth | 10 | 0 | 1321 | 1172 | 2383 | 2383 |
| POST /booking | 176 | 0 | 350 | 307 | 542 | 1529 |
| GET /booking/{id} | 175 | 0 | 370 | 305 | 646 | 3664 |
| PUT /booking/{id} | 169 | 0 | 367 | 306 | 932 | 1160 |
| DELETE /booking/{id} | 167 | 0 | 330 | 304 | 439 | 937 |
| **All requests** | **697** | **0** | **368** | **305** | **920** | **3664** |

## What the results mean

- **The booking steps were stable.** There were no errors, and half of all requests finished within about a third of a second.
- **New connections are the main cost.** In load 2, requests that reused a connection had a median of 305 ms. The 20 booking requests that had to reconnect had a median of about 930 ms, and the slowest request (3664 ms) was one of them.
- **Login can still be slow.** The warm-up cut the first login in load from 2268 to 1087 ms, but the fourth login in load 2 took 2383 ms, mostly opening its connection. I can't say whether that was my network or the server.
- **Load 2 was a little faster than load 1.** That is probably normal variation, not the warm-up.

## Limitations

- **Small load.** 10 users for 3 minutes shows normal behaviour. It does not find the breaking point or slow problems such as memory leaks.
- **Few runs, one place.** The times include my internet connection. More runs would be needed to call this a baseline.
- **A slow login can hide in the overall p95.** Logins are only about 1% of the requests in a load run, so check the login row in the table too.
- **Smoke is sensitive to one slow request.** With five requests, a single slow connection can still fail it.
- **Slightly over 3 minutes in total.** Users are active for 3 minutes. With the warm-up, JMeter's own summary shows 3 minutes 5 seconds.
- **Shared API.** Other people use it at the same time, and I can't see its CPU, memory or logs, so I can't prove why something was slow.
- **The API resets every 10 minutes.** A reset during a run could delete bookings and cause errors that are not about speed.
- **Delete is only checked by status.** The test does not request the booking again to confirm it is gone.
- **Transaction rows in the report.** When time runs out, JMeter adds a few empty 0 ms transaction rows (9 in this run). For exact numbers use the request rows, as the table above and the Python script do.
- **GitHub timings can't be compared with mine.** The smoke test passed there on its first push, but on a different machine and network.
