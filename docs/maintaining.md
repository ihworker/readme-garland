# Notes for maintainers

**The nightly pictures.** `pages.yml` renews the pictures for the one-line version. GitHub pauses schedules after 60 days without activity in this repository too. The garland on our own README makes a commit whenever a holiday starts or ends, so the schedule is always awake while something is up and nothing can get stuck on other people's pages. The longest silence with every holiday on is 206 days, from Easter to Halloween. Any commit in spring or summer is enough; otherwise press **Enable workflow** in the Actions tab in October.

**Traffic.** GitHub Pages has a soft limit of 100 GB a month. A strip is about 10 KB on the wire, and GitHub keeps copies of outside pictures, so not every visit reaches us.

**Moving dates.** Easter is calculated. The Lunar New Year is a list up to 2060 in `holidays/lunar-new-year.json`, taken from the new moon in Beijing time. Do not replace it with `Intl.DateTimeFormat`: it is one day off in 2027 and 2030. A test fails when fewer than five years are left.

**A new version.** People use `@v1`, so nothing reaches them until that tag moves. Wait until **Test** and **Self-test** are green on the commit you want to release: that is the last look at it before people get it. Then:

```bash
git tag v1.0.1 && git tag -f v1 && git push origin v1.0.1 && git push -f origin v1
```

`release-check.yml` then dresses and undresses a throwaway branch with `ihworker/readme-garland@v1`, exactly as the README tells people to. A change that alters what somebody's settings mean belongs in `v2`.
