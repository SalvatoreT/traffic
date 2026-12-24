# Traffic-science bibliography for the North Oakland (Rockridge) neighborhood traffic simulator

Compiled 2026-11-11. Second (verification) pass 2026-11-11.

## READ FIRST: verification method and limits

- Pass 1 (network blocked) verified entries only from search snippets. Pass 2 (this version, 2026-11-11) had `api.crossref.org`, `export.arxiv.org`/`arxiv.org/pdf`, NCBI eutils and several open pages (traffic-simulation.de, FHWA, LibreTexts) reachable. `doi.org` returned 403, and publisher sites (ScienceDirect, SAGE, TRB, NAP, TØI brage) were blocked or paywalled.
- Pass 3 (2026-11-12) added the multimodal parameter sources in section 6 ([Fitzpatrick2006], [OBrien2022], [Twaddle2016] and others), [Lubbe2022] in 5.2 and [FHWA-SSAM2008] in 7.2. Each entry says whether the numbers were read in the source or only in an abstract.
- Pass 4 (2026-11-12) added section 7.4, the documentation and guidance sources read for `docs/simulator-audit.md`. Hosts reachable with a plain HTTP client that day included sumo.dlr.de, matsim.org, gov.uk, content.tfl.gov.uk, ops.fhwa.dot.gov, docs.aimsun.com and a-b-street.github.io; web.archive.org, github.com and several PDF hosts (core.ac.uk, tandfonline) did not answer or returned 403.
- What was checked, and how:
  - Every entry tagged V-partial or UNVERIFIED in pass 1 was re-resolved against Crossref (DOI lookup or bibliographic query) or the arXiv API. Fields were corrected from those records.
  - About 45 of the "V" entries were spot-checked against Crossref by DOI. All exist. Two had metadata errors (fixed): Marshall & Ferenchak 2019 (article no. 100539, not pp. 285-301) and the CityFlow page range.
  - Equations and parameter values were checked against full text that could be read (arXiv PDFs, Treiber's traffic-simulation.de pages, an FHWA HPMS appendix, an FHWA/SWOV table, a Virginia Tech thesis quoting VT-CPFM, a LibreTexts open textbook, a Wisconsin roundabout-software report quoting NCHRP 572). Each equation block carries a **Checked against:** line naming its source, or **unchecked - from memory**.
- Verification tags:
  - **[V]**: existence and core citation (authors, year, venue, volume/pages/DOI) confirmed by a Crossref or arXiv record (pass 2) or by multiple search records (pass 1, noted where no pass-2 record was possible).
  - **[V-partial]**: the item exists but some field or the content was not confirmed. The gap is flagged inline.
  - **[V-meta]**: metadata confirmed by Crossref/arXiv, but the full text was not read, so content notes come from abstracts only.
  - **[UNVERIFIED]**: not confirmed. Check before citing.
- Still blocked or unread: the Schakel 2010 IDM+ equation (IEEE, paywalled), HCM 6th/7th chapters themselves (only secondary reproductions seen), NCHRP 572/672 text, Webster 1958/1966 originals, Elvik 2013 and the urban exponents of Elvik 2009 (TØI/ScienceDirect blocked), Mahmud 2017 and Allen 1978 text.
- Corrections found in pass 1 (kept for the record):
  - Anvari et al. 2015 authors are Anvari, Bell, Sivakumar, Ochieng (Ben-Akiva is not an author).
  - Keyvan-Ekbatani et al. 2012 authors are Keyvan-Ekbatani, Kouvelas, Papamichail, Papageorgiou.
  - Johari et al. 2021 authors are Johari, Keyvan-Ekbatani, Leclercq, Ngoduy, Mahmassani.
  - Thomas & Aldred 2024 is in *Case Studies on Transport Policy*, not *Journal of Transport & Health*.
- Corrections found in pass 2:
  - [Zhang2022] first author is Yifan Zhang (Zhang, Chen, Wang, Zheng, Wu), *TR-C* 145, 103926; it was listed as "Zhang, C. et al.".
  - [Zhang2024] confirmed as Zhang & Sun, *IEEE TITS* 25(8), 9308-9320. It is calibrated on highD (not pNEUMA).
  - [Mercader2020] is *TR-C* 110, 275-290.
  - [Huang2002] title is "...on Crashes and Injuries" (TRR 1784, 80-90, DOI 10.3141/1784-11); the earlier title text was wrong.
  - [Hymel2019] is *Transport Policy* 76, 57-66.
  - [Ahn2002] co-authors (Ahn, Rakha, Trani, Van Aerde) confirmed; *J. Transp. Eng.* 128(2), 182-190.
  - [Twaddle2014] confirmed (authors, TRR 2434, 140-146), but the Crossref title is "Bicycles in Urban Areas".
  - [Verlinghieri2025] is in *Journal of Transport Geography* 128, 104360.
  - [Loder2019] DOI is 10.1038/s41598-019-51539-5.
  - Equations corrected: MOBIL threshold (0.2 not 0.1 m/s2), ballistic-update stopping rule, Tefft AIS4+ and death figures kept (confirmed), Elvik exponents added (rural), HCM follow-up values confirmed, roundabout capacity equation added. See each block.

- Deep links (pass 5, 2026-11-16): an entry's `Links:` line holds `label → URL` pairs separated by ` · ` and ends with `checked <date>`. The first pair is the primary link. When its label is the title as the entry writes it, the Sources tab links the title and shows the other pairs in parentheses after the citation line; otherwise every pair appears in the parentheses. A link is the most specific target found: a text fragment (`#:~:text=`) on the passage the project uses, a section anchor, a PDF `#page=N`, a DOI, or the dataset record.
  - Every URL was fetched on 2026-11-16 and answered HTTP 200. For a text fragment the quoted text was found in the fetched HTML, for a PDF page the expected text was found on that page, and for an anchor the id exists. DOIs were checked against Crossref, because `doi.org` answers 403 from the cloud session where this was done.
  - PDF page numbers are positions in the PDF file, which can differ from the printed page numbers.
  - No `Links:` line means no deeper link could be verified: [Webster1958], [Webster1966], [Beckmann1956], [BPR1964], [Furness1965], [Fratar1954], [Hayward1972] and [Allen1978] are print only with no online copy found; [Sunkari2004] is in a journal that is not indexed; [ITE-TGM11] is a paid manual; [CVC21453], [CVC21760] and [CVC275] are on hosts that answer 403 (leginfo, Justia, FindLaw); [Rodegerdts2007] is on a TRB host that was unreachable; [Cabannes2018] has a TRID record that reset the connection; [Elvik2009] has no report page that could be reached.
  - Corrections from this pass: the Walk Wheel Cycle Trust guide moved (the old URL redirects), the Oakland counts dataset has a canonical address with its title in the path, and the NACTO guide PDF answers on `nacto.org` (the entry says it answered 403 in an earlier pass).
---

## 1. Car-following models

### 1.1 Core model: IDM

**[Treiber2000]** [V] Treiber, M., Hennecke, A., Helbing, D. (2000). Congested traffic states in empirical observations and microscopic simulations. *Physical Review E* 62(2), 1805–1824. DOI 10.1103/PhysRevE.62.1805 (Crossref). arXiv cond-mat/0002177 (full text read for the IDM equations).
Links: Congested traffic states in empirical observations and microscopic simulations → https://arxiv.org/pdf/cond-mat/0002177#page=29 · IDM definition, arXiv p. 4 → https://arxiv.org/pdf/cond-mat/0002177#page=4 · DOI → https://doi.org/10.1103/PhysRevE.62.1805 · checked 2026-11-16
Introduces the Intelligent Driver Model. Bottlenecks are modeled by locally raising the time headway T.

**IDM equations** (**Checked against:** [Treiber2000] arXiv cond-mat/0002177 Eq. 6-7 and Table I, and traffic-simulation.de/info/info_IDM.html, 2026-11-11):

```
dv/dt = a * [ 1 - (v/v0)^delta - (s*(v,dv)/s)^2 ]
s*(v,dv) = s0 + max(0, v*T + v*dv/(2*sqrt(a*b)))
```

- `v` is speed, `dv = v - v_leader` is the approach rate (positive when closing), `s` is the net bumper-to-bumper gap, `delta = 4`.
- The original [Treiber2000] form is `s* = s0 + s1*sqrt(v/v0) + vT + v*dv/(2*sqrt(ab))`. The project form sets `s1 = 0`, as the paper itself does.
- Parameters: `v0` desired speed, `T` desired time gap, `s0` minimum jam gap, `a` max acceleration, `b` comfortable deceleration.
- **Highway reference values, checked:**
  - [Treiber2000] Table I: v0 = 120 km/h, T = 1.6 s, a = 0.73 m/s², b = 1.67 m/s², s0 = 2 m, delta = 4.
  - [Kesting2010] Table 1 (cars): v0 = 120 km/h, T = 1.5 s, s0 = 2.0 m, a = 1.4 m/s², b = 2.0 m/s² (trucks: 85 km/h, 2.0 s, 4.0 m, 0.7, 2.0).
  - traffic-simulation.de table: car v0 120 km/h, T 1.5 s, s0 2 m, a 0.3 m/s² (deliberately low there to provoke stop-and-go), b 3.0. It states that realistic a is 0.8-2.5 m/s², realistic b is about 2 m/s², and that "for city traffic one would adapt the desired speed while the other parameters essentially can be left unchanged".
- **Model in the simulator:** the IIDM of [Treiber2014] (below) with these parameters. The urban means are those calibrated on signal-discharge data in [Treiber2014]: T = 1.2 s, a = 1.5 m/s2, s0 = 2 m.
- **Urban values for this project, earlier priors** (**unchecked - from memory**; use as priors only): v0 ≈ 25–50 km/h (street limit or local speed), T ≈ 1.0–1.5 s, s0 ≈ 2 m, a ≈ 1.0–1.5 m/s², b ≈ 1.5–2.0 m/s².
  - Calibrate on [Barmpounakis2020] (pNEUMA) or on [Vasconcelos2025].
  - Treat the urban values as priors only.

**[Treiber2013]** [V] Treiber, M., Kesting, A. (2013). *Traffic Flow Dynamics: Data, Models and Simulation.* Springer, Berlin/Heidelberg. ISBN 978-3-642-32459-8. DOI 10.1007/978-3-642-32460-4.
Links: Traffic Flow Dynamics: Data, Models and Simulation → https://doi.org/10.1007/978-3-642-32460-4 · checked 2026-11-16
The textbook reference for IDM, the numerics, calibration and fuel consumption. The first implementation reference.

**[Kesting2009]** [V-meta] Kesting, A., Treiber, M., Helbing, D. (2009). Agents for traffic simulation. In: Uhrmacher & Weyns (eds.), *Multi-Agent Systems: Simulation and Applications*, CRC Press, ch. 11, pp. 325–356. DOI 10.1201/9781420070248.ch11. arXiv 0805.0300 (journal_ref confirmed by the arXiv API).
Links: Agents for traffic simulation → https://doi.org/10.1201/9781420070248.ch11 · arXiv full text → https://arxiv.org/pdf/0805.0300 · checked 2026-11-16
Driver-agent parameterization (reaction time, desired speed, time gap, anticipation). The parameter table was not read; use [Kesting2010] Table 1 and [Treiber2000] Table I for values.

**[Treiber2006]** [V] Treiber, M., Kesting, A., Helbing, D. (2006). Delays, inaccuracies and anticipation in microscopic traffic models. *Physica A* 360(1), 71–88. DOI 10.1016/j.physa.2005.05.001 (Crossref).
Links: Delays, inaccuracies and anticipation in microscopic traffic models → https://doi.org/10.1016/j.physa.2005.05.001 · checked 2026-11-16
Adds finite reaction time, estimation errors modeled as Wiener processes, and anticipation to IDM. This is the canonical stochastic and human-factors extension.

**[Treiber2015]** [V] Treiber, M., Kanagaraj, V. (2015). Comparing numerical integration schemes for time-continuous car-following models. *Physica A* 419, 183–195. arXiv 1403.4881.
Links: Comparing numerical integration schemes for time-continuous car-following models → https://arxiv.org/pdf/1403.4881#page=8 · DOI → https://doi.org/10.1016/j.physa.2014.09.061 · checked 2026-11-16
DOI 10.1016/j.physa.2014.09.061 (Crossref). Compares Euler, ballistic update, Heun (trapezoidal) and RK4. The ballistic update has only about 30% of Euler's discretization error at equal cost. The paper recommends the ballistic and trapezoidal schemes. For h ≤ 0.5 s the order of performance is RK4, trapezoidal, ballistic, Euler, but RK4 is worst once lane changes are included.
**Implementation note** (**Checked against:** [Treiber2015] arXiv 1403.4881 Eq. 14-15, and traffic-simulation.de which states that any update step below 0.5 s gives essentially the same IDM result):

```
a = a_IDM(x, v, ...)              # evaluated once, at the start of the step
if v + a*dt < 0:                  # vehicle would stop within this step
    x += -v*v / (2*a)             # stopping position (a < 0 here); Eq. 15
    v  = 0
else:
    x += v*dt + 0.5*a*dt*dt
    v += a*dt
```

- **Correction:** the earlier note ("clamp v at zero") is wrong for position. Simply clamping `v` while still adding `0.5*a*dt²` makes the vehicle roll backwards or overshoot its stop. Use the stopping-position rule above.
- Use dt ≈ 0.1–0.5 s (0.2 s suggested).

### 1.2 Variants and improvements

**[Kesting2010]** [V] Kesting, A., Treiber, M., Helbing, D. (2010). Enhanced intelligent driver model to access the impact of driving strategies on traffic capacity. *Phil. Trans. R. Soc. A* 368(1928), 4585–4605. DOI 10.1098/rsta.2010.0084. arXiv 0912.3613.
Links: Enhanced intelligent driver model to access the impact of driving strategies on traffic capacity → https://arxiv.org/pdf/0912.3613#page=4 · CAH and ACC equations 2.3 to 2.4, arXiv p. 5 → https://arxiv.org/pdf/0912.3613#page=5 · DOI → https://doi.org/10.1098/rsta.2010.0084 · checked 2026-11-16
The "constant-acceleration heuristic" (CAH) blended with IDM (the "ACC model"), which fixes unrealistic braking in cut-in and small-gap situations. Treiber's traffic-simulation.de uses this ACC model as its car-following model.
**Relevance:** this is the fix for cut-ins at merges, filtered diverters and turning movements in the simulator.

**CAH and ACC-blend equations** (**Checked against:** [Kesting2010] arXiv 0912.3613 Eq. 2.3-2.4 and Table 1):

```
a_l~ = min(a_l, a)                                   # leader acceleration, capped at own a
a_CAH = v^2 * a_l~ / (v_l^2 - 2 s a_l~)                              if v_l (v - v_l) <= -2 s a_l~
      = a_l~ - (v - v_l)^2 * Theta(v - v_l) / (2 s)                  otherwise
a_ACC = a_IDM                                                        if a_IDM >= a_CAH
      = (1-c) a_IDM + c a_CAH + b * tanh((a_IDM - a_CAH)/b)          otherwise
```

- `Theta` is the Heaviside step; `c` is the "coolness factor", 0.99 in the paper (realistic range 0.95-1.00).
- The CAH uses `s`, `v`, `v_l` and `a_l`. A simulator that does not track leader acceleration can pass `a_l = 0` (an approximation, not tested here).

**[Treiber2014]** [V] Treiber, M., Kesting, A. (2014). Automatic and efficient driving strategies while approaching a traffic light. *17th International IEEE Conference on Intelligent Transportation Systems (ITSC)*, pp. 1122-1128. DOI 10.1109/ITSC.2014.6957838 (Crossref). arXiv 1408.5498 (full text read, 2026-11-12).
Links: Automatic and efficient driving strategies while approaching a traffic light → https://arxiv.org/pdf/1408.5498#page=2 · DOI → https://doi.org/10.1109/ITSC.2014.6957838 · checked 2026-11-16
Uses the Improved Intelligent-Driver Model (IIDM) of Chapter 11 of [Treiber2013] (Chapter 11, DOI 10.1007/978-3-642-32460-4_11, Crossref-confirmed) and calibrates it on queue-discharge trajectories at a signal (NGSIM Lankershim Boulevard data).

**IIDM equations** (**Checked against:** [Treiber2014] arXiv 1408.5498 eq. 1-3, which gives the case v <= v0 only):

```
z = s*(v, v_l) / s          s* = s0 + max(v T + v (v - v_l) / (2 sqrt(a b)), 0)      (same as the IDM)
a_free = a [1 - (v/v0)^delta]
dv/dt = a (1 - z^2)                    if z >= 1
      = a_free (1 - z^(2 a / a_free))  otherwise
```

- The paper states that in the IIDM the time-gap parameter T is exactly the steady-state time gap, while the plain IDM follows at a somewhat larger gap, and that a platoon with equal desired speeds does not disperse. The steady-state gap is s0 + v T for v < v0, so the lane capacity is v0 / (T v0 + s0 + L).
- **Calibrated urban values** (identical drivers, read in the paper): effective vehicle length 6.5 m (4.5 m car plus s0 = 2 m), a = 1.5 m/s2, T = 1.2 s, b = 2 m/s2, v0 = 50 km/h. With heterogeneous drivers, independent uniform values of length, T and a with a standard deviation of about 30% of their means reproduce the observed scatter of discharge times.
- **Not read:** the branch for v > v0 (the book chapter). The simulator uses a_free + a (1 - z^2) for z >= 1 and a_free otherwise there, an ASSUMPTION.

**[Schakel2010]** [V] Schakel, W.J., van Arem, B., Netten, B.D. (2010). Effects of cooperative adaptive cruise control on traffic flow stability. *Proc. 13th IEEE ITSC*, Funchal, pp. 759–764. DOI 10.1109/ITSC.2010.5625133.
Links: Effects of cooperative adaptive cruise control on traffic flow stability → https://doi.org/10.1109/ITSC.2010.5625133 · checked 2026-11-16
Crossref confirms the paper. A 2025 IDM review (arXiv 2506.05909) cites IDM+ as resolving the mismatch between the time-gap parameter T and steady-state conditions, but gives no equation. **The IDM+ equation is unchecked - from memory** (the paper is IEEE-paywalled). The usual statement is `a * min[1-(v/v0)^4, 1-(s*/s)^2]`. Because it could not be checked, prefer the CAH/ACC blend above for the cut-in fix, which was checked.

**[Krauss1997]** [V] Krauß, S., Wagner, P., Gawron, C. (1997). Metastable states in a microscopic model of traffic flow. *Physical Review E* 55(5), 5597–5602. DOI 10.1103/PhysRevE.55.5597 (Crossref).
Links: Metastable states in a microscopic model of traffic flow → https://doi.org/10.1103/PhysRevE.55.5597 · checked 2026-11-16
The collision-free, stochastic Krauß model, which is SUMO's default. The cheap alternative if IDM proves too stiff.

### 1.3 Calibration on urban and drone data (recent)

**[Barmpounakis2020]** [V] Barmpounakis, E., Geroliminis, N. (2020). On the new era of urban traffic monitoring with massive drone data: The pNEUMA large-scale field experiment. *Transportation Research Part C* 111, 50–71. DOI 10.1016/j.trc.2019.11.023.
Links: On the new era of urban traffic monitoring with massive drone data: The pNEUMA large-scale field experiment → https://doi.org/10.1016/j.trc.2019.11.023 · checked 2026-11-16
The pNEUMA dataset: 10 drones over about 1.3 km² of central Athens, about 0.5M trajectories, open data (Zenodo, via open-traffic.epfl.ch). Volume and pages (111, 50–71) confirmed by Crossref.

**[Zhang2022]** [V-meta] Zhang, Y., Chen, X., Wang, J., Zheng, Z., Wu, K. (2022). A generative car-following model conditioned on driving styles. *Transportation Research Part C* 145, 103926. DOI 10.1016/j.trc.2022.103926. arXiv 2112.05399.
Links: A generative car-following model conditioned on driving styles → https://doi.org/10.1016/j.trc.2022.103926 · arXiv full text → https://arxiv.org/pdf/2112.05399 · checked 2026-11-16
A hybrid model: an IDM with time-varying parameters (expressing inter- and intra-driver heterogeneity) plus a neural-process generator for driving styles. **Correction:** the first author is Yifan Zhang (the earlier entry said "Zhang, C."). The abstract does not name the dataset, so the earlier "calibrated on pNEUMA" claim is **not confirmed** and has been dropped.

**[Zhang2024]** [V-meta] Zhang, C., Sun, L. (2024). Bayesian calibration of the intelligent driver model. *IEEE Transactions on Intelligent Transportation Systems* 25(8), 9308–9320. DOI 10.1109/TITS.2024.3354102. arXiv 2210.03571.
Links: Bayesian calibration of the intelligent driver model → https://doi.org/10.1109/TITS.2024.3354102 · arXiv full text → https://arxiv.org/pdf/2210.03571 · checked 2026-11-16
Hierarchical Bayesian posterior over IDM parameters with Gaussian-process temporally correlated errors (memory-augmented IDM, MA-IDM). The abstract states it is evaluated on **highD** (highway), not urban data. Useful for sampling heterogeneous driver parameters, but its numbers are not urban priors.

**[Zhou2025]** [V] Zhou, S., Zheng, S., Xu, T., Treiber, M., Tian, J., Jiang, R. (2025). On the calibration of stochastic car following models. *Transportation Research Part B* 196, 103224. DOI 10.1016/j.trb.2025.103224 (Crossref confirms the author list). arXiv 2302.04648.
Links: On the calibration of stochastic car following models → https://doi.org/10.1016/j.trb.2025.103224 · arXiv full text → https://arxiv.org/pdf/2302.04648 · checked 2026-11-16
Common calibration objectives (multiple-runs mean error, MLE) are biased for stochastic models. MRMin is near-unbiased. Spacing as the measure of performance does not always beat speed.

**[Vasconcelos2025]** [V] Vasconcelos, L., Bandeira, J.M. (2025). Calibration of the Intelligent Driver Model (IDM) at the microscopic level. *Future Transportation* 5(2), 57. DOI 10.3390/futuretransp5020057.
Links: Calibration of the Intelligent Driver Model (IDM) at the microscopic level → https://doi.org/10.3390/futuretransp5020057 · checked 2026-11-16
A two-step urban calibration (manual physical-parameter fit, then bounded simultaneous optimization) on instrumented-vehicle data from an urban route. Crossref confirms the journal record and an earlier preprint (10.20944/preprints202501.0468.v1). The paper's parameters were not read.

**[Punzo2016]** [V] Punzo, V., Montanino, M. (2016). Speed or spacing? Cumulative variables, and convolution of model errors and time in traffic flow models validation and calibration. *Transportation Research Part B* 91, 21–33. DOI 10.1016/j.trb.2016.04.012.
Links: Speed or spacing? Cumulative variables, and convolution of model errors and time in traffic flow models validation and calibration → https://doi.org/10.1016/j.trb.2016.04.012 · checked 2026-11-16
Calibrating on traveled space (a cumulative variable) is more robust than calibrating on speed or acceleration. The NGSIM and IDM use in the paper was not confirmed.

**[Treiber2013cal]** [V] Treiber, M., Kesting, A. (2013). Microscopic calibration and validation of car-following models: a systematic approach. *Procedia – Social and Behavioral Sciences* 80, 922–939. DOI 10.1016/j.sbspro.2013.05.050 (DOI, year and pages confirmed by Crossref). arXiv 1403.4990.
Links: Microscopic calibration and validation of car-following models: a systematic approach → https://doi.org/10.1016/j.sbspro.2013.05.050 · arXiv full text → https://arxiv.org/pdf/1403.4990 · checked 2026-11-16
Data preparation, local MLE and global least-squares calibration. A practical recipe.

**[Krajewski2018]** [V] Krajewski, R., Bock, J., Kloeker, L., Eckstein, L. (2018). The highD dataset: A drone dataset of naturalistic vehicle trajectories on German highways for validation of highly automated driving systems. *Proc. 21st IEEE ITSC*, Maui, pp. 2118–2125. DOI 10.1109/ITSC.2018.8569552. arXiv 1810.05642.
Links: The highD dataset: A drone dataset of naturalistic vehicle trajectories on German highways for validation of highly automated driving systems → https://doi.org/10.1109/ITSC.2018.8569552 · arXiv full text → https://arxiv.org/pdf/1810.05642 · checked 2026-11-16
About 110k vehicles, 16.5 h. Highway only, so use it for IDM free-flow and lane-change statistics, not urban values.

**[Bock2020]** [V] Bock, J., Krajewski, R., Moers, T., Runde, S., Vater, L., Eckstein, L. (2020). The inD dataset: A drone dataset of naturalistic road user trajectories at German intersections. *2020 IEEE Intelligent Vehicles Symposium (IV)*, pp. 1929–1934. DOI 10.1109/IV47402.2020.9304839. arXiv 1911.07602. Authors and venue confirmed by Crossref and the arXiv API.
Links: The inD dataset: A drone dataset of naturalistic road user trajectories at German intersections → https://doi.org/10.1109/IV47402.2020.9304839 · arXiv full text → https://arxiv.org/pdf/1911.07602 · checked 2026-11-16
Four intersections, 10 h, more than 11.5k road users including cyclists and pedestrians (dataset size from recall, not re-read). Useful for intersection and gap-acceptance statistics. The companion roundabout dataset is Krajewski, Moers, Bock, Vater, Eckstein (2020), "The rounD dataset", *IEEE ITSC 2020* (DOI 10.1109/ITSC45102.2020.9294728, Crossref-confirmed).

**NGSIM:** no separate dataset-paper entry was verified. Cite via [Punzo2016] and the US DOT NGSIM data page if needed. [UNVERIFIED as a standalone entry]

---

## 2. Lane changing

**[Kesting2007]** [V] Kesting, A., Treiber, M., Helbing, D. (2007). General lane-changing model MOBIL for car-following models. *Transportation Research Record* 1999, 86–94. DOI 10.3141/1999-10 (Crossref).
Links: General lane-changing model MOBIL for car-following models → https://doi.org/10.3141/1999-10 · checked 2026-11-16
MOBIL, the "minimising overall braking induced by lane changes" model. A conference version is Treiber & Kesting (2009), "Modeling lane-changing decisions with MOBIL", *Traffic and Granular Flow '07*, pp. 211–221, DOI 10.1007/978-3-540-77074-9_19 (Crossref).

**MOBIL equations** (**Checked against:** Kesting/Treiber/Helbing, "An open-source microscopic traffic simulator", arXiv 1012.4913 Eq. 4-5, and Treiber's traffic-simulation.de/info/info_MOBIL.html; the [Kesting2007] paper itself was not read):

```
Safety:    a_n' >= -b_safe                       (new follower's acceleration after the change)
Incentive: [a_c' - a_c] + p * ([a_n' - a_n] + [a_o' - a_o]) > Δa_th  (+ Δa_bias for asymmetric / keep-right rules)
```

- `a_c` is the changer, `a_n` the new follower, `a_o` the old follower. Primed values are after the change. All accelerations come from the longitudinal model (IDM).
- `p` is politeness. Treiber's page: p in ]0, 0.5] is realistic, p = 0 is purely selfish, p = 1 with Δa_th = 0 gives the original "minimise overall braking" rule.
- **Parameter values, checked** (traffic-simulation.de): b_safe = 4 m/s² (must stay below the maximum deceleration of about 9 m/s²), Δa_th = 0.2 m/s² (must stay below the lowest IDM `a` of any vehicle type), keep-right bias Δa_bias = 0.2 m/s² (European rules only).
- **Correction:** the earlier value Δa_th ≈ 0.1 m/s² was wrong; the source value is 0.2 m/s².
- Treiber's own implementation ignores the old follower's term and adds a minimum time between lane changes to prevent lane hopping.
- A statistical MOBIL calibration is mentioned in a Springer paper (s10010-021-00439-0). That paper was not fully identified.
- For urban single-lane-per-direction streets, MOBIL matters mainly on the arterials (Telegraph, College, Claremont). Local streets will not need lane changing in v1.

**[Gipps1986]** [V] Gipps, P.G. (1986). A model for the structure of lane-changing decisions. *Transportation Research Part B* 20(5), 403–414. DOI 10.1016/0191-2615(86)90012-3.
Links: A model for the structure of lane-changing decisions → https://doi.org/10.1016/0191-2615%2886%2990012-3 · checked 2026-11-16
The rule-based hierarchy, designed for urban driving with signals, obstructions and heavy vehicles. Use it for the "should I change lanes now?" decision structure around turns.

**[Zheng2014]** [V] Zheng, Z. (2014). Recent developments and research needs in modeling lane changing. *Transportation Research Part B* 60, 16–32. DOI 10.1016/j.trb.2013.11.009.
Links: Recent developments and research needs in modeling lane changing → https://doi.org/10.1016/j.trb.2013.11.009 · checked 2026-11-16
The standard survey.

**Gap found:** a recent MOBIL calibration on highD or pNEUMA was searched for and **not found**. Do not claim one exists.

---

## 3. Intersections

### 3.1 Signalized

**[Webster1958]** [V-partial] Webster, F.V. (1958). *Traffic signal settings.* Road Research Technical Paper No. 39, HMSO, London.
Number and role were corroborated by secondary citations (Allsop 1971, SWOV, Salter). No catalog record or full text was seen.

**Webster equations:**

```
C_opt = (1.5 L + 5) / (1 - Y)        L = total lost time (s), Y = Σ critical flow ratios (y = q/s)
Uniform delay d1 = C (1 - g/C)^2 / (2 (1 - (g/C) x))    (= 0.5 C (1-g/C)^2 / (1 - (g/C) x), x capped at 1 in the HCM form)
```

- **Checked against:** C_opt, in the LibreTexts open textbook *Fundamentals of Transportation* (6.02 Traffic Signals), which attributes it to Webster (1958). Also the University of Idaho NIATT lab manual, which says to round up to a multiple of 5 s and takes L as the sum of intergreens (via search summary). The uniform-delay form matches the HCM uniform-delay term as shown in lecture slides (search summary); the HCM chapter itself was not read.
- **Webster's full delay formula** is `d = C(1-λ)²/(2(1-λx)) + x²/(2q(1-x)) − 0.65 (C/q²)^(1/3) x^(2+5λ)` with λ = g/C. **Unchecked - from memory**: search results confirmed the three-part structure (uniform, random, empirical correction) but not the coefficient 0.65 or the exponent. The random term diverges as x → 1, and sources note both models are inaccurate near X = 1 (uniform delay holds well for X ≤ 0.85).
- Saturation flow about 1900 veh/h/lane (HCM) or 1800 (Webster era) and lost time about 4 s per phase: **unchecked - from memory**.

**[Webster1966]** [V-partial] Webster, F.V., Cobbe, B.M. (1966). *Traffic Signals.* Road Research Technical Paper No. 56, HMSO. Existence confirmed indirectly (cited in TRRL Research Report 67, per search summary).

**[FHWA-SIG2004]** [V] Federal Highway Administration (2004). *Signalized Intersections: Informational Guide*, FHWA-HRT-04-091, August 2004. Chapter 7 read at `https://www.fhwa.dot.gov/publications/research/safety/04091/07.cfm` (no DOI found).
Links: Signalized Intersections: Informational Guide → https://www.fhwa.dot.gov/publications/research/safety/04091/07.cfm#:~:text=have%20been%20observed%20to%20range%20between%201%2C500%20and%202%2C000 · ideal saturation flow 1,900 → https://www.fhwa.dot.gov/publications/research/safety/04091/07.cfm#:~:text=uses%20a%20default%20ideal%20saturation%20flow%20rate%20of%201%2C900 · 1985 HCM planning capacity of about 1,400 → https://www.fhwa.dot.gov/publications/research/safety/04091/07.cfm#:~:text=showed%20that%20the%20capacity%20for%20the%20critical%20lanes%20at%20a%20signalized%20intersection%20was%20approximately%201%2C400 · checked 2026-11-16
States that the HCM 2000 uses a default ideal saturation flow of 1,900 passenger cars per hour per lane (3.6 m lanes, through movements only, no pedestrians, bicyclists or grades), that saturation headway is measured from the fourth vehicle in the queue, that saturation flow rates "have been observed to range between 1,500 and 2,000 passenger cars per hour per lane", and that effective green is displayed green minus start-up loss plus end gain. It also gives the 1985 HCM planning capacity of about 1,400 veh/h for the critical lane at a signalized intersection.

**[FHWA-STM2008]** [V] Federal Highway Administration (2008). *Signal Timing Manual*, FHWA-HOP-08-024. Chapters 3, 4 and 5 read at `https://ops.fhwa.dot.gov/publications/fhwahop08024/chapter3.htm`, `.../chapter4.htm` and `.../chapter5.htm` (chapters 4 and 5 read 2026-11-13; no DOI found; the 2nd edition is NCHRP Report 812, DOI 10.17226/22097, not read). Chapter 6 (Coordination) read 2026-11-15 at `.../chapter6.htm` (HTTP 200): section 6.2.2 says "The MUTCD provides the guidance that traffic signals within 800 meters (0.5 miles) of each other along a corridor should be coordinated unless operating on different cycle lengths"; section 6.3.1, "Cycle lengths must be the same for all intersections in the coordination plan"; section 6.6.2 describes critical-intersection methods, where the cycle is set at the intersection with the highest demand; section 6.4.3 notes that "During periods of oversaturated conditions, bandwidth solutions may result in poor performance, often simultaneous offsets are more effective". Chapter 4 re-read 2026-11-16 (`.../chapter4.htm`, HTTP 200): section 4.8.4 (left-turn detection, protected-permissive mode) "assumes that one or two vehicles can be served at the end of the conflicting through phase", and for permissive operation warns of "stranding a turning vehicle in the intersection at the end of the permissive period"; the split-phasing section lists among its conditions that "an approach lane is shared by the through and left-turn movements yet the left-turn volume is sufficient to justify a left-turn phase" and a need for "one or more left-turn lanes on each approach" without room for separation in the middle of the intersection.
Links: Signal Timing Manual → https://ops.fhwa.dot.gov/publications/fhwahop08024/chapter3.htm#:~:text=is%20commonly%20assumed%20to%20be%20approximately%202%20seconds · coordination within 800 m, section 6.2 → https://ops.fhwa.dot.gov/publications/fhwahop08024/chapter6.htm#:~:text=traffic%20signals%20within%20800%20meters%20%280.5%20miles%29%20of%20each%20other · one cycle length, section 6.3.1 → https://ops.fhwa.dot.gov/publications/fhwahop08024/chapter6.htm#:~:text=Cycle%20lengths%20must%20be%20the%20same%20for%20all%20intersections · oversaturated offsets, section 6.4.3 → https://ops.fhwa.dot.gov/publications/fhwahop08024/chapter6.htm#:~:text=During%20periods%20of%20oversaturated%20conditions%2C%20bandwidth%20solutions%20may%20result%20in%20poor%20performance · pedestrian phase, section 5.3.3 → https://ops.fhwa.dot.gov/publications/fhwahop08024/chapter5.htm · checked 2026-11-16
States that the start-up lost time "is commonly assumed to be approximately 2 seconds", that after about the fourth vehicle the flow stabilizes at the saturation flow rate, that the ideal saturation flow rate is typically assumed to be 1,900 passenger cars per hour per lane, and that yellow extension (vehicles that cross during the yellow) is a further effect to account for in effective green. Chapter 4 (Traffic Signal Design) section 4.3.6 lists the factors for choosing left-turn phasing (left-turn and opposing through volumes, number of opposing through lanes, cycle length, opposing speed, sight distance, crash history) with a flowchart, and section 4.4.1 describes the lead-lead sequence; it does not give the Harders permissive capacity. Section 4.2.1: "Typically, a pedestrian movement is associated with the concurrent vehicular phase running parallel and adjacent to it." Section 4.3.1: permissive operation "requires left-turning drivers to yield to the conflicting vehicle and pedestrian traffic streams". Chapter 5 (Basic Signal Timing Procedure and Controller Parameters) section 5.3.3: the pedestrian phase is a walk interval, a pedestrian clearance interval (flashing don't walk) and solid don't walk; when the clearance interval begins, pedestrians "should either complete their crossing if already in the intersection or refrain from entering the intersection until the next pedestrian walk interval"; clearance time is the crossing distance divided by the walking speed (4.0 ft/s cited from the MUTCD, 3.5 ft/s from later work); Table 5-8 gives walk intervals of 7 s at typical pedestrian volume and 4 s at negligible volume.

**[Varaiya2013]** [V] Varaiya, P. (2013). The max-pressure controller for arbitrary networks of signalized intersections. In: Ukkusuri & Ozbay (eds.), *Advances in Dynamic Network Modeling in Complex Transportation Systems*, Springer, pp. 27–66. DOI 10.1007/978-1-4614-6243-9_2 (Crossref confirms title, pages and DOI; the Crossref container is listed as "Complex Networks and Dynamic Systems"). A *Transportation Research Part C* version ("Max pressure control of a network of signalized intersections", 2013) was **not found**. The chapter is the confirmed source.
Links: The max-pressure controller for arbitrary networks of signalized intersections → https://doi.org/10.1007/978-1-4614-6243-9_2 · checked 2026-11-16

**Max-pressure rule** (**Checked against:** Liu & Gayah, "A novel max pressure algorithm based on traffic delay", arXiv 2202.03290 Eq. 1-3, which restates Varaiya's original; [Varaiya2013] itself was not read):

```
w(l,m) = x(l,m) - Σ_{n in O_m} H(m,n) x(m,n)       # movement weight: own queue minus turn-ratio-weighted downstream queues
p(S_j) = Σ_{(l,m) in S_j} C(l,m) w(l,m)            # phase pressure; C = saturation flow of the movement
S*     = argmax_j p(S_j)
```

- This matches the earlier written form. In the original ("Original-MP") model `x` is the vehicle count on a point-queue link and downstream capacity is treated as infinite.
- **Property:** decentralized, needs no demand knowledge, and maximally stabilizing (serves all demand that any signal plan can serve). Strong v1 adaptive controller. Known weakness: it ignores finite link storage and spillover (the motivation for [Kouvelas2014] and travel-time variants).

**[Kouvelas2014]** [V] Kouvelas, A., Lioris, J., Fayazi, S.A., Varaiya, P. (2014). Maximum pressure controller for stabilizing queues in signalized arterial networks. *Transportation Research Record* 2421, 133–141. DOI 10.3141/2421-15 (Crossref). The arterial extension, accounting for finite link storage.
Links: Maximum pressure controller for stabilizing queues in signalized arterial networks → https://doi.org/10.3141/2421-15 · checked 2026-11-16

**[Mercader2020]** [V] Mercader, P., Uwayid, W., Haddad, J. (2020). Max-pressure traffic controller based on travel times: An experimental analysis. *Transportation Research Part C* 110, 275–290. DOI 10.1016/j.trc.2019.10.002 (Crossref). Cycle-based travel-time weights. Liu & Gayah (arXiv 2202.03290) describe it as using travel time per cycle as the weight, which grows convexly with queue length. The "first real-world implementation" claim is the authors' own and was not checked. Follow-ups by Zoabi & Haddad (2022 ITSC, 2025 *TR-C* 175, 105070) exist in Crossref.
Links: Max-pressure traffic controller based on travel times: An experimental analysis → https://doi.org/10.1016/j.trc.2019.10.002 · checked 2026-11-16

**[Wei2019]** [V] Wei, H., Chen, C., Zheng, G., Wu, K., Gayah, V., Xu, K., Li, Z. (2019). PressLight: Learning max pressure control to coordinate traffic signals in arterial network. *Proc. 25th ACM SIGKDD*, pp. 1290–1298. DOI 10.1145/3292500.3330949 (Crossref).
Links: PressLight: Learning max pressure control to coordinate traffic signals in arterial network → https://doi.org/10.1145/3292500.3330949 · checked 2026-11-16
RL reward built on max-pressure theory. A reference for later, learning-based signal retiming.

### 3.2 Unsignalized, all-way stop

**[HCM7]** [V-partial] Transportation Research Board (2022). *Highway Capacity Manual 7th Edition: A Guide for Multimodal Mobility Analysis.* National Academies Press.
Links: Highway Capacity Manual 7th Edition: A Guide for Multimodal Mobility Analysis → https://nap.nationalacademies.org/catalog/26432/highway-capacity-manual-7th-edition-a-guide-for-multimodal-mobility-analysis · DOI → https://doi.org/10.17226/26432 · checked 2026-11-16
Whether the 7th-edition AWSC model changes from the 2010/6th edition is not confirmed. Sources conflict. HCM 6th ed. (2016) is the safer cite, and the model is the same iterative departure-headway method.
Seen: the departure headway is a base plus adjustments for left, right and heavy vehicles, with the iteration starting at 3.2 s (NCHRP guidebook snippet). Per-degree-of-conflict saturation headway values were **not** seen. They must be taken from the HCM chapter.
**Read 2026-11-12:** the HCM 7 base saturation headways (3.9, 4.7, 5.8, 7.0 and 9.6 s for cases 1 to 5) are in [NCHRP08-135]. **Simulator note:** for v1, model AWSC by first-come-first-served with a discharge headway of about 3–4 s, falling to about 2–3 s in same-direction platoons (recalled, UNVERIFIED).

**[NCHRP08-135]** [V-partial] Rural Highway Analysis Guidebook (NCHRP Project 08-135), chapter 10, "All-Way Stop-Controlled Intersection Analysis Methodology", `https://nchrp-08-135.github.io/Guidebook/HCMawsc.html` (read 2026-11-12). Reproduces the HCM 7th edition AWSC procedure. **HCM 7 Exhibit 21-15**, base saturation headway for geometry group 1 (one-lane approaches): case 1 3.9 s, case 2 4.7 s, case 3 5.8 s, case 4 7.0 s, case 5 9.6 s (the cases are degrees of conflict). Departure headway is the probability-weighted sum over the cases (eq. 21-28) and the iteration starts at 3.2 s. The adjustment values for left turns, right turns and heavy vehicles and the case probabilities were not read here. The HCM itself was not opened, so this entry vouches for [HCM7] only through the reproduction.
Links: Rural Highway Analysis Guidebook → https://nchrp-08-135.github.io/Guidebook/HCMawsc.html#:~:text=Exhibit%2021%2D15%3A%20Saturation%20Headway%20Values%20by%20Case%20and%20Geometry%20Group · checked 2026-11-16

**[Fambro1991]** [V] Fambro, D.B., Gaston, G.D., Hoff, C.M. (1991). *Comparison of Two Protected-Permitted Lead-Lag Left-Turn Phasing Arrangements.* Research Report 0989-1F, Texas Transportation Institute, Texas A&M University System, for the Texas State Department of Highways and Public Transportation, May 1991. `https://rosap.ntl.bts.gov/view/dot/83813/dot_83813_DS1.pdf` (U.S. DOT repository; downloaded and read 2026-11-16 with `pdftotext`, HTTP 200; no DOI). Read in the source: the 1985 HCM permitted left-turn capacity is the larger of (1400 - V_o) g/C and the sneakers, "Number of sneakers per cycle, 2 per cycle" (p. 9); permitted left turns across random opposing traffic use Drew's negative-exponential gap model with critical gap T_c, turning headway H and total opposing flow (through plus right), and "Field studies performed by Fambro et al. produced a recommended critical gap of 4.5 seconds, and a turning headway of 2.5 seconds" (pp. 10-11); "the time available for left-tum movements did not begin until the longest opposing lane queue dissipated" (p. 11); the conceptual model runs a saturated green while the opposing queue clears, then an unsaturated green at the permitted saturation flow, and reduces the final queue by the sneakers (pp. 17-21). Measured at three Dallas-area sites with protected-permitted phasing: critical gap 5.1 s (5.0 to 5.3 by site; critical headway 5.4 s), against 3.8 to 5.8 s in the literature it reviews (Table 5, p. 45); mean turning headway 2.24 s with two opposing lanes and 2.57 s with three (Table 6, p. 47); 0.88 sneakers per cycle on average (0 to 3, Table 7, p. 48), against the HCM's two, with the remark that permitted-only phasing may see more. A sneaker is "a left-tum made during the clearance of the permissive left-tum and adjacent through phase" (p. 46). Used for the permissive-left critical gap at signals (`TC_PERMITTED_LEFT`) and the expected range of validation cases p1 to p3, and with the same parameter band of b3, b4, b9 and l1.
Links: Comparison of Two Protected-Permitted Lead-Lag Left-Turn Phasing Arrangements → https://rosap.ntl.bts.gov/view/dot/83813/dot_83813_DS1.pdf#page=27 · critical gap and turning headway, PDF p. 30 → https://rosap.ntl.bts.gov/view/dot/83813/dot_83813_DS1.pdf#page=30 · checked 2026-11-16

### 3.3 Unsignalized, gap acceptance

**[Brilon1999]** [V] Brilon, W., Koenig, R., Troutbeck, R.J. (1999). Useful estimation procedures for critical gaps. *Transportation Research Part A* 33(3–4), 161–186. DOI 10.1016/S0965-8564(98)00048-2.
Links: Useful estimation procedures for critical gaps → https://doi.org/10.1016/S0965-8564%2898%2900048-2 · checked 2026-11-16
Recommends maximum likelihood (Troutbeck) and Hewitt's method. The test criterion is independence from major-street volume.

**Gap-acceptance equations:**

```
Potential capacity of a minor movement (HCM TWSC / Harders form):
c_p = v_c * exp(-v_c * t_c / 3600) / (1 - exp(-v_c * t_f / 3600))
      v_c = conflicting flow (veh/h), t_c = critical gap (s), t_f = follow-up time (s)
Per-driver rule in microsim: accept the first lead/lag gap >= t_c (draw t_c from a lognormal for heterogeneity).
```

- **Checked against:** the FHWA HPMS Field Manual Appendix 6 (fhwa.dot.gov/ohim/hpmsmanl/appn6.cfm), which reproduces the HCM-2000 TWSC potential-capacity method: `c_p,x = v_c,x e^(-v_c,x t_c,x/3600) / (1 - e^(-v_c,x t_f,x/3600))`, with `t_c,x = t_c,base + P_HV t_c,HV` (t_c,HV = 1.0 s for roads with at most two through lanes, else 2.0) and `t_f,x = t_f,base + P_HV t_f,HV` (t_f,HV = 0.9 s, else 1.0). The microsim accept-rule and the lognormal heterogeneity are design choices, not from a source.
- **Base values, checked against a secondary reproduction of the HCM:**
  - FHWA HPMS Table 11 (HCM-2000-based): right turn t_c = 6.2 s, t_f = 3.3 s; through t_c = 6.5 s, t_f = 4.0 s; left turn t_c = 7.1 s, t_f = 3.5 s.
  - PTV Visum documentation (states it follows HCM 6th ed., which is essentially unchanged from 2010): t_c,base major left 4.1, minor right 6.2 (6.9 on roads with 4 or more major lanes), minor through 6.5, minor left 7.1 (7.5 with 4+ lanes).
  - Major-street left t_f = 2.2 s: seen in one study guide citing HCM 7th ed. only. **The HCM chapter tables were not read**, so treat these as the standard defaults but confirm the exact HCM 6/7 values (which also include adjustments for grade, T-intersections and two-stage gaps) before claiming HCM compliance.

**[TxDOT-TSAP]** [V] Texas Department of Transportation. *Traffic and Safety Analysis Procedures Manual*, section 3.2.8 "Validation", Tables 3-1 and 3-2, `https://www.txdot.gov/manuals/des/tsp/chapter-3-traffic-volume-and-forecasting-/3-2-existing-traffic-volumes/3-2-8-validation.html` (read 2026-11-12). The tables give the capacities of the HCM 7th edition: basic freeway segment, per lane, free-flow speed 75 mph 2,400, 70 mph 2,400, 65 mph 2,350, 60 mph 2,300, 55 mph 2,250 pc/h/ln; multilane highway 45 mph 1,900 and 50 mph 2,000 pc/h/ln; single-lane ramp, free-flow speed above 50 mph 2,200, above 40 to 50 mph 2,100, above 30 to 40 mph 2,000, 20 to 30 mph 1,900, below 20 mph 1,800 pc/h. A secondary reproduction of the HCM table, so the HCM itself is still unread.
Links: Traffic and Safety Analysis Procedures Manual → https://www.txdot.gov/manuals/des/tsp/chapter-3-traffic-volume-and-forecasting-/3-2-existing-traffic-volumes/3-2-8-validation.html#GUID-031029ef-b522-44d7-82ee-0a773978b189:~:text=Table%203%2D1%20and%20Table%203%2D2%20show%20the%20capacities,HCM%207th%20edition · checked 2026-11-16

**[CVC21453]** [V-partial] California Vehicle Code section 21453 (red signal rules, right turn on red). Read 2026-11-12 in the Legislative Counsel's text of the enrolled bill AB 909 (2009-10), `https://www.leginfo.ca.gov/pub/09-10/bill/asm/ab_0901-0950/ab_909_bill_20100831_enrolled.html`, which restates the section. Subdivision (b) as enrolled in 2010: a driver facing a steady circular red signal alone "shall stop at a marked limit line, but if none, before entering the crosswalk on the near side of the intersection or, if none, then before entering the intersection, and may turn right, or turn left from a one-way street onto a one-way street, except when a sign is in place prohibiting the turn. A driver making the turn shall yield the right-of-way to pedestrians lawfully within an adjacent crosswalk and to any vehicle that has approached or is approaching so closely as to constitute an immediate hazard." The 2010 bill text is not the current code (the section has been amended since, and the leginfo and Justia code pages answered 403 or did not resolve), so the current wording is unread. Search summaries of the current section say the same after-stop rule and that a steady red arrow does not allow the turn; that is unverified.

**[Virkler1998]** [V-meta] Virkler, M.R., Krishna, S. (1998). Gap acceptance capacity for right turns at signalized intersections. *Transportation Research Record* 1646, 47-53. DOI 10.3141/1646-06 (Crossref). Abstract read (Crossref): examines "the capacity for right turns into gaps at signalized intersections, through right turn on red (RTOR) and free rights", compares the HCM, SIDRA and a stop-sign analogy (SSA), and measures capacity at seven right-turn-only lanes. It reports that "the HCM procedure to estimate RTOR volumes may not properly estimate those volumes" and that the SSA "tends to overestimate right-turn capacity by ignoring the effect of short phase lengths". Full text not read, so it gives the method (gap acceptance, stop-sign analogy) but no parameter value used here.
Links: Gap acceptance capacity for right turns at signalized intersections → https://doi.org/10.3141/1646-06 · checked 2026-11-16

**[Stewart1995]** [V-meta] Stewart, J.D., Hodgson, J.R. (1995). Estimation of right turn on red saturation flow rates. *Canadian Journal of Civil Engineering* 22(3), 535-543. DOI 10.1139/l95-062 (Crossref). Abstract read (Crossref): saturation flow rates for right turns on red were measured at six signalized intersections in Kingston, Ontario "as a function of conflicting through traffic", gap sizes were estimated from them, and a regression gives an equation for RTOR saturation flow; "the gap acceptance behaviour of drivers varied both spatially and temporally". Canadian data; full text and the equation not read.
Links: Estimation of right turn on red saturation flow rates → https://doi.org/10.1139/l95-062 · checked 2026-11-16

### 3.4 Roundabouts and mini-circles

**[Rodegerdts2010]** [V-partial] Rodegerdts, L. et al. (2010). *Roundabouts: An Informational Guide, 2nd ed.*, NCHRP Report 672, TRB. No record or text was retrieved in either pass (TRB hosts unreachable). It is a widely cited report, but this session cannot confirm the details. Roundabout capacity values below come from **NCHRP Report 572** (Rodegerdts et al., 2007, *Roundabouts in the United States*, a separate report), which was seen only as quoted in a secondary report (see [Rodegerdts2007]).
Links: Roundabouts: An Informational Guide, 2nd ed → https://nap.nationalacademies.org/catalog/22914/roundabouts-an-informational-guide-second-edition · checked 2026-11-16

**[Rodegerdts2007]** [V-partial] Rodegerdts, L. et al. (2007). NCHRP Report 572, TRB. Existence and role confirmed by a Wisconsin roundabout-software evaluation report (topslab.wisc.edu, RoundaboutSoftwareEvaluation-Final.pdf): "published in 2007... eighteen single-lane and seven two-lane sites", with the HCM 2010 adopting its single-lane model. The report itself was not read.

**Roundabout entry capacity** (**Checked against:** the same Wisconsin report's model table, which lists the NCHRP/HCM-2010 single-lane model with intercept 1130 pcu/h and slope 1.00×10⁻³; equation typography was not extractable, so the exponential form is the standard reading of that table):

```
c_entry = 1130 * exp(-1.0e-3 * v_circ)         pcu/h, single-lane entry, v_circ = circulating flow (pcu/h)
generic Siegloch form used for calibration: c = (3600/t_f) * exp(-v_circ * (t_c - t_f/2) / 3600)
```

- The report states the two-lane models have the same 1130 intercept with slightly different slopes (right lane versus left lane differ by at most about 28 pcu/h).
- Calibration is by changing t_c and t_f, which move the intercept and slope. Typical values: **unchecked - from memory** (single-lane t_c ≈ 4-5 s, t_f ≈ 2.6-3.1 s). One source in pass 1 quoted an HCM 2016 average follow-up headway of about 2.6 s (secondary).
- Per the FHWA "Accelerating Roundabouts" summary seen in pass 1, HCM 2010 tends to underestimate capacity.
- The same report notes local calibration can differ materially from the NCHRP 572 model (Wisconsin sites had follow-up headways about 0.5 s lower).
- **Use (round 29):** `params::TF_CIRCLE` = 3600 / 1130 = 3.19 s and `params::TC_CIRCLE` = 3.6 + t_f / 2 = 5.19 s are this model read in the Siegloch form above (arithmetic, not values read in NCHRP Report 572). The simulator blocks a circle entry for t_c - t_f / 2 = 3.6 s per circulating vehicle, ending when that vehicle has passed the entry.

**[Retting2001]** [V] Retting, R.A., Persaud, B.N., Garder, P.E., Lord, D. (2001). Crash and injury reduction following installation of roundabouts in the United States. *American Journal of Public Health* 91(4), 628–631. DOI 10.2105/AJPH.91.4.628 (Crossref; author list not returned in the record).
Links: Crash and injury reduction following installation of roundabouts in the United States → https://doi.org/10.2105/AJPH.91.4.628 · checked 2026-11-16
Empirical Bayes before/after at 24 intersections converted from signal or stop control: about −38% all crashes and about −76% injury crashes. About −90% for fatal/incapacitating, as reported in the abstract.
**Caveat:** these are mostly single-lane, higher-volume intersections, not neighborhood mini-circles. Do not transfer the magnitudes to residential traffic circles without adjustment.

---

## 4. Network-level dynamics, route choice, demand

### 4.1 Macroscopic fundamental diagram (MFD)

**[Daganzo2007]** [V] Daganzo, C.F. (2007). Urban gridlock: Macroscopic modeling and mitigation approaches. *Transportation Research Part B* 41(1), 49–62. DOI 10.1016/j.trb.2006.03.001.
Links: Urban gridlock: Macroscopic modeling and mitigation approaches → https://doi.org/10.1016/j.trb.2006.03.001 · checked 2026-11-16
Aggregate neighborhood accumulation-based models and perimeter control. Corrigendum in vol. 41(3), p. 379.

**[Geroliminis2008]** [V] Geroliminis, N., Daganzo, C.F. (2008). Existence of urban-scale macroscopic fundamental diagrams: Some experimental findings. *Transportation Research Part B* 42(9), 759–770. DOI 10.1016/j.trb.2008.02.002.
Links: Existence of urban-scale macroscopic fundamental diagrams: Some experimental findings → https://doi.org/10.1016/j.trb.2008.02.002 · checked 2026-11-16
Yokohama detectors plus taxi GPS. A low-scatter relation between network flow and density, linked to trip completion rate.

**[Geroliminis2011]** [V] Geroliminis, N., Sun, J. (2011). Properties of a well-defined macroscopic fundamental diagram for urban traffic. *Transportation Research Part B* 45(3), 605–617. DOI 10.1016/j.trb.2010.11.004 (Crossref).
Links: Properties of a well-defined macroscopic fundamental diagram for urban traffic → https://doi.org/10.1016/j.trb.2010.11.004 · checked 2026-11-16
The spatial distribution of density drives scatter. No well-defined MFD for freeways (hysteresis).

**[Gayah2011]** [V] Gayah, V.V., Daganzo, C.F. (2011). Clockwise hysteresis loops in the macroscopic fundamental diagram: An effect of network instability. *Transportation Research Part B* 45(4), 643–655. DOI 10.1016/j.trb.2010.11.006.
Links: Clockwise hysteresis loops in the macroscopic fundamental diagram: An effect of network instability → https://doi.org/10.1016/j.trb.2010.11.006 · checked 2026-11-16
Loops arise from uneven congestion, especially when drivers do not reroute. Adaptive route choice reduces them.

**[Keyvan2012]** [V] Keyvan-Ekbatani, M., Kouvelas, A., Papamichail, I., Papageorgiou, M. (2012). Exploiting the fundamental diagram of urban networks for feedback-based gating. *Transportation Research Part B* 46(10), 1393–1403. DOI 10.1016/j.trb.2012.06.008.
Links: Exploiting the fundamental diagram of urban networks for feedback-based gating → https://doi.org/10.1016/j.trb.2012.06.008 · checked 2026-11-16
Perimeter gating, reducing delay in a Chania case study.

**[Loder2019]** [V] Loder, A., Ambühl, L., Menendez, M., Axhausen, K.W. (2019). Understanding traffic capacity of urban networks. *Scientific Reports* 9, 16283. DOI 10.1038/s41598-019-51539-5 (DOI from Crossref; article number from pass 1).
Links: Understanding traffic capacity of urban networks → https://www.nature.com/articles/s41598-019-51539-5 · DOI → https://doi.org/10.1038/s41598-019-51539-5 · checked 2026-11-16
More than 40 cities. Network topology explains about 90% of the variation in the MFD critical point. Critical accumulation scales sublinearly with network size.
**Use:** the validation check. The simulated neighborhood's MFD (accumulation against trip completion rate) should show a plausible peak.

**[Johari2021]** [V] Johari, M., Keyvan-Ekbatani, M., Leclercq, L., Ngoduy, D., Mahmassani, H.S. (2021). Macroscopic network-level traffic models: Bridging fifty years of development toward the next era. *Transportation Research Part C* 131, 103334. DOI 10.1016/j.trc.2021.103334.
Links: Macroscopic network-level traffic models: Bridging fifty years of development toward the next era → https://doi.org/10.1016/j.trc.2021.103334 · checked 2026-11-16
Review covering equilibrium and dynamic network models, MFD-based control and open gaps.

### 4.2 Route choice and assignment

**[Wardrop1952]** [V] Wardrop, J.G. (1952). Some theoretical aspects of road traffic research. *Proc. Institution of Civil Engineers* 1(3), 325–362. DOI 10.1680/ipeds.1952.11259 (Crossref confirms the pages).
Links: Some theoretical aspects of road traffic research → https://doi.org/10.1680/ipeds.1952.11259 · checked 2026-11-16
The user-equilibrium and system-optimum principles.

**[Beckmann1956]** [V-partial] Beckmann, M., McGuire, C.B., Winsten, C.B. (1956). *Studies in the Economics of Transportation.* Yale University Press. Confirmed through retrospectives (Boyce; Nagurney).
Mathematical formulation of Wardrop's first principle.

**[BPR1964]** [V-partial] Bureau of Public Roads (1964). *Traffic Assignment Manual.* US Department of Commerce. The primary document was **not** seen. The function is confirmed through secondary sources (**unchecked against the primary**).
`t = t0 * (1 + α (v/c)^β)` with the default α = 0.15, β = 4 (snippet). These defaults are known to fit poorly for some road types.
**Note:** for a microsim, travel times come from simulation (equilibrium by iterating), so BPR is only a fast prior or a heuristic router.

**[Peeta2001]** [V] Peeta, S., Ziliaskopoulos, A.K. (2001). Foundations of dynamic traffic assignment: The past, the present and the future. *Networks and Spatial Economics* 1(3/4), 233–265. DOI 10.1023/A:1012827724856 (Crossref).
Links: Foundations of dynamic traffic assignment: The past, the present and the future → https://doi.org/10.1023/A:1012827724856 · checked 2026-11-16
The DTA survey.

**[BarGera2002]** [V] Bar-Gera, H. (2002). Origin-based algorithm for the traffic assignment problem. *Transportation Science* 36(4), 398–417. DOI 10.1287/trsc.36.4.398.549.
Links: Origin-based algorithm for the traffic assignment problem → https://doi.org/10.1287/trsc.36.4.398.549 · checked 2026-11-16
A converging alternative to Frank–Wolfe. A later *Transportation Science* note reports a flaw in the second-derivative step. This is probably overkill for a neighborhood-sized network.

**Practical v1 route choice** (design suggestion, no citation): iterative day-to-day updating with MSA-style blending, or perturbed shortest paths (stochastic user equilibrium via logit), on a network of a few hundred links, run client-side.

### 4.2b Route-switching indifference bands and navigation-app use (added 2026-11-12)

Checked on 2026-11-12: DOIs and bibliographic fields resolved through Crossref (`api.crossref.org`). Crossref returned abstracts only for [Mahmassani1987] and [Srinivasan2000]; for the others the content notes come from search-result descriptions and are marked. No source below gives an indifference band for short neighborhood trips, so the band in the simulator is an ASSUMPTION (`params::SWITCH_BAND`).

**[Mahmassani1987]** [V-meta] Mahmassani, H.S., Chang, G.-L. (1987). On boundedly rational user equilibrium in transportation systems. *Transportation Science* 21(2), 89-99. DOI 10.1287/trsc.21.2.89 (Crossref). Abstract read: a boundedly rational user equilibrium holds when all users are satisfied with their current travel choices; properties and existence conditions are given for a single bottleneck and for several. Full text not read, so the indifference-band values of the experiments are not recorded here.
Links: On boundedly rational user equilibrium in transportation systems → https://doi.org/10.1287/trsc.21.2.89 · checked 2026-11-16

**[Srinivasan2000]** [V-meta] Srinivasan, K.K., Mahmassani, H.S. (2000). Modeling inertia and compliance mechanisms in route choice behavior under real-time information. *Transportation Research Record* 1725, 45-53. DOI 10.3141/1725-07 (Crossref). Abstract read: route choice under real-time information is modeled through compliance with the information and inertia (the tendency to continue on the current path); both were supported by simulator-experiment data. Full text not read.
Links: Modeling inertia and compliance mechanisms in route choice behavior under real-time information → https://doi.org/10.3141/1725-07 · checked 2026-11-16

**[Lou2010]** [V-meta] Lou, Y., Yin, Y., Lawphongpanich, S. (2010). Robust congestion pricing under boundedly rational user equilibrium. *Transportation Research Part B* 44(1), 15-28. DOI 10.1016/j.trb.2009.06.004 (Crossref). Bibliographic fields only; no abstract was returned and the text was not read.
Links: Robust congestion pricing under boundedly rational user equilibrium → https://doi.org/10.1016/j.trb.2009.06.004 · checked 2026-11-16

**[Di2016]** [V-meta] Di, X., Liu, H.X. (2016). Boundedly rational route choice behavior: A review of models and methodologies. *Transportation Research Part B* 85, 142-179. DOI 10.1016/j.trb.2016.01.002 (Crossref). Bibliographic fields only; the text was not read.
Links: Boundedly rational route choice behavior: A review of models and methodologies → https://doi.org/10.1016/j.trb.2016.01.002 · checked 2026-11-16

**[Di2017]** [V-meta] Di, X., Liu, H.X., Zhu, S., Levinson, D.M. (2017). Indifference bands for boundedly rational route switching. *Transportation* 44(5), 1169-1194. DOI 10.1007/s11116-016-9699-1 (Crossref). From a search-result description, not the paper: travelers switch only when the time saving exceeds an indifference band, assumed lognormal across travelers, and estimated from GPS traces around the I-35W bridge replacement in Minneapolis. The estimated values were not obtained (the full-text copies found were blocked).
Links: Indifference bands for boundedly rational route switching → https://doi.org/10.1007/s11116-016-9699-1 · checked 2026-11-16

**[Guin2021]** [V-partial] Guin, A., Hunter, M.P., Watkins, K.E. (STRIDE Project A brief). *How Do Drivers Change Their Routes When Using Navigation Apps?* University of Florida Transportation Institute, STRIDE Southeastern Transportation Research, Innovation, Development and Education Center. `https://stride.ce.ufl.edu/wp-content/uploads/sites/153/2021/08/Project-A-Brief-Part-I-Guin-Final-Accessible-3.pdf` (HTTP 200, two-page brief read in full on 2026-11-12). The year is taken from the upload path; Crossref has no record. Interview-administered questionnaire, N = 237, plus Google Location History traces of 27 drivers around an I-85 bridge closure in Atlanta. Reported: 46% of respondents used navigation apps for regular commute trips; first-time trips (78%) and infrequent trips (74%) are the trips for which drivers most often use apps; a 3 to 5 min time saving was required for users to accept a routing change; 46% of app users follow the suggested route on 80 to 99% of trips and another 25% on all trips. The brief notes a small location-data sample. Used for `params::GUIDED_SHARE` (46%, the commute figure; transfer to local trips in this area is an assumption).
Links: How Do Drivers Change Their Routes When Using Navigation Apps? → https://stride.ce.ufl.edu/wp-content/uploads/sites/153/2021/08/Project-A-Brief-Part-I-Guin-Final-Accessible-3.pdf#page=1 · checked 2026-11-16

### 4.3 Demand generation

**[LODES]** [V-partial] US Census Bureau, LEHD Origin-Destination Employment Statistics (LODES), v8, block-level OD, RAC and WAC files. `https://lehd.ces.census.gov/data/lodes/LODES8/`. Technical documentation: LODESTechDoc8.4.pdf.
Links: LEHD Origin-Destination Employment Statistics (LODES) → https://lehd.ces.census.gov/data/lodes/LODES8/ca/ · file structure, LODESTechDoc8.4 PDF p. 5 → https://lehd.ces.census.gov/data/lodes/LODES8/LODESTechDoc8.4.pdf#page=5 · checked 2026-11-16
Home-side flows are partially synthetic and work-side flows carry noise infusion, so counts at small areas are approximate. Provides commute OD at block level. The search found no ready-made paper on using LODES to drive trip generation, so none is cited.
**Gap partly filled (pass 2):**

**[Sen2025]** [V-meta, preprint] Sen, R., Talusan, J.P., Dubey, A., Mukhopadhyay, A., Samaranayake, S., Laszka, A. (2025). MoveOD: Synthesizing origin-destination commute distribution from U.S. Census data. arXiv 2510.18858 (authors, title and date confirmed by the arXiv API; not known to be peer-reviewed). An open-source pipeline combining ACS departure-time and travel-time distributions with LODES residence-to-workplace flows, county geometry and a road network to produce commuter OD tables with departure times for any US county. The authors report a Hamilton County, TN case (about 150k synthetic trips). The most directly relevant LODES-to-OD source found. Full text not read beyond the abstract.
Links: arXiv full text → https://arxiv.org/pdf/2510.18858 · checked 2026-11-16

**[Matet2024]** [V-meta] Matet, B., Côme, E., Furno, A., Hörl, S., Oukhellou, L., El Faouzi, N.-E. (2024). Improving the generation of synthetic travel demand using origin–destination matrices from mobile phone data. *Transportation* 53(3), 1107–1139. DOI 10.1007/s11116-024-10524-2 (Crossref). Uses mobile-phone OD matrices, **not LODES**. Relevant only as a method for calibrating synthetic demand to an observed OD matrix. (Initial name spelling "El Faouzi N" in Crossref; full given name not confirmed.)
Links: Improving the generation of synthetic travel demand using origin–destination matrices from mobile phone data → https://doi.org/10.1007/s11116-024-10524-2 · checked 2026-11-16

Still **not found:** a peer-reviewed paper that specifically turns LODES block-level flows into microsimulation trips for a neighborhood. LODES also covers only commute trips (about a fifth of trips), so non-work trips need another source.

**Demand-synthesis methods and datasets (added 2026-11-11 for `data/demand/README.md`):**

**[DemingStephan1940]** [V] Deming, W.E., Stephan, F.F. (1940). On a least squares adjustment of a sampled frequency table when the expected marginal totals are known. *Annals of Mathematical Statistics* 11(4), 427–444. DOI 10.1214/aoms/1177731829 (Crossref). The origin of iterative proportional fitting (IPF). Stephan (1942), *Ann. Math. Stat.* 13(2), 166–178, DOI 10.1214/aoms/1177731604 (Crossref), gives the iterative form. Content not read.
Links: On a least squares adjustment of a sampled frequency table when the expected marginal totals are known → https://doi.org/10.1214/aoms/1177731829 · checked 2026-11-16

**[Furness1965]** [UNVERIFIED] Furness, K.P. (1965). Time function iteration. *Traffic Engineering and Control* 7(7), 458–460. Cited from memory as the origin of the doubly-constrained "Furness" balancing used in trip distribution. A search for it found no record, and Crossref does not index the journal. Cite it as "Furness balancing = IPF" via [DemingStephan1940] until a record is seen.

**[Fratar1954]** [V-partial] Fratar, T.J. (1954). Vehicular trip distribution by successive approximations. *Traffic Quarterly* 8(1), 53–65. Confirmed by a TRID record (trid.trb.org/View/692385) and by a reference list in an ASCE paper (1993). No DOI, and the text was not read. A different 1954 item, Fratar/Voorhees/Raff in *Highway Research Board Proceedings* 33 (TRID 120891), shares the topic and should not be conflated.

**[VanZuylen1980]** [V-meta] Van Zuylen, H.J., Willumsen, L.G. (1980). The most likely trip matrix estimated from traffic counts. *Transportation Research Part B: Methodological* 14(3), 281–293. DOI 10.1016/0191-2615(80)90008-9 (Crossref record read 2026-11-12: title, both authors, volume, issue, pages). Crossref carries no abstract and the paper was not opened, so only its title is relied on: it states the problem of estimating an origin-destination table from link counts by the most likely table. The scaling rule in `tools/lib/fit-counts.ts` is our own implementation of count-based matrix adjustment and was not checked against this paper's equations.
Links: The most likely trip matrix estimated from traffic counts → https://doi.org/10.1016/0191-2615%2880%2990008-9 · checked 2026-11-16

**[Willumsen1981]** [V-meta] Willumsen, L.G. (1981). Simplified transport models based on traffic counts. *Transportation* 10(3), 257–278. DOI 10.1007/BF00148462 (Crossref record read 2026-11-12: title, author, volume, issue, pages). Not opened; no abstract in Crossref. Cited with [VanZuylen1980] as the count-based matrix estimation literature. A Crossref search for a 1990 gradient-approach paper on OD matrix adjustment returned no matching record, so none is cited.
Links: Simplified transport models based on traffic counts → https://doi.org/10.1007/BF00148462 · checked 2026-11-16

**[PowellSheffi1982]** [V-meta] Powell, W.B., Sheffi, Y. (1982). The convergence of equilibrium algorithms with predetermined step sizes. *Transportation Science* 16(1), 45–55. DOI 10.1287/trsc.16.1.45 (Crossref record and abstract read 2026-11-12: authors, volume, issue, pages, date). The abstract says a predetermined sequence of step sizes in a descent direction converges to the equilibrium assignment under regularity conditions; the paper itself was not opened, so the step rule of 1/n (the method of successive averages) is the standard choice named here, not a quotation. Used in `tools/lib/assign.ts` (`assignMsa`) for the averaging of the passes. Sheffi's textbook treats the same method; see [Sheffi1985], which was read for route choice in round 31.
Links: The convergence of equilibrium algorithms with predetermined step sizes → https://doi.org/10.1287/trsc.16.1.45 · checked 2026-11-16

#### Simulation-based and bi-level OD estimation (added 2026-11-19)

Added for calibration rounds 48 and 49, whose count fit takes assignment shares from simulator runs and iterates. Every record below was resolved against Crossref on 2026-11-19 (title, authors, year, venue, volume, pages, DOI). Where an entry says "abstract read", the text came from the Crossref or OpenAlex record, not the paper. No full text was opened for any of them: publisher pages answered 403, and ideas.repec.org and research.tudelft.nl did not resolve from this session. `doi.org` links were not fetched. Our method differs from all of these: it is a static multiplicative fit that pools simulated pair shares over seeds and passes with 1/n weights, where these papers estimate by gradient, least squares or heuristic search against a simulator's response.

**[Yang1992]** [V-meta] Yang, H., Sasaki, T., Iida, Y., Asakura, Y. (1992). Estimation of origin-destination matrices from link traffic counts on congested networks. *Transportation Research Part B: Methodological* 26(6), 417–434. DOI 10.1016/0191-2615(92)90008-K (Crossref record). Abstract not read from a primary record. A search-engine summary of the EconPapers abstract says the model drops the fixed-route-share assumption and handles congestion with a bi-level formulation; that summary is unconfirmed. Supports only the existence of a bi-level formulation for congested networks.
Links: Estimation of origin-destination matrices from link traffic counts on congested networks → https://doi.org/10.1016/0191-2615%2892%2990008-K · checked 2026-11-19

**[CascettaNguyen1988]** [V-meta] Cascetta, E., Nguyen, S. (1988). A unified framework for estimating or updating origin/destination matrices from traffic counts. *Transportation Research Part B: Methodological* 22(6), 437–455. DOI 10.1016/0191-2615(88)90024-0 (Crossref record; no abstract in Crossref, OpenAlex or Semantic Scholar). Only the title is relied on: estimating or updating a matrix from counts.
Links: A unified framework for estimating or updating origin/destination matrices from traffic counts → https://doi.org/10.1016/0191-2615%2888%2990024-0 · checked 2026-11-19

**[Cascetta1984]** [V-meta] Cascetta, E. (1984). Estimation of trip matrices from traffic counts and survey data: A generalized least squares estimator. *Transportation Research Part B: Methodological* 18(4–5), 289–299. DOI 10.1016/0191-2615(84)90012-2 (Crossref record; no abstract found). Only the title is relied on: a generalized least squares estimator that combines counts with survey data.
Links: Estimation of trip matrices from traffic counts and survey data → https://doi.org/10.1016/0191-2615%2884%2990012-2 · checked 2026-11-19

**[Bell1991]** [V-meta] Bell, M.G.H. (1991). The estimation of origin-destination matrices by constrained generalised least squares. *Transportation Research Part B: Methodological* 25(1), 13–22. DOI 10.1016/0191-2615(91)90010-G (Crossref record; no abstract found). Only the title is relied on: generalized least squares with constraints on the estimate. Which constraints (non-negativity, totals) was not read.
Links: The estimation of origin-destination matrices by constrained generalised least squares → https://doi.org/10.1016/0191-2615%2891%2990010-G · checked 2026-11-19

**[Cascetta1993]** [V-meta] Cascetta, E., Inaudi, D., Marquis, G. (1993). Dynamic estimators of origin-destination matrices using traffic counts. *Transportation Science* 27(4), 363–373. DOI 10.1287/trsc.27.4.363 (Crossref record and abstract read). The abstract says the estimators use time-varying counts, "can combine counts with other available information, e.g., out-dated matrices and surveys", are formulated as optimization problems (simultaneous and sequential), and that a generalized least squares estimator was tested on the Brescia–Padua motorway where "true" OD flows were available, with results "generally satisfactory" even without a priori information. Supports: counts plus an outdated matrix as a prior in an optimization, and testing against known true OD flows. The test network is a motorway, not a congested urban grid.
Links: Dynamic Estimators of Origin-Destination Matrices Using Traffic Counts → https://doi.org/10.1287/trsc.27.4.363 · checked 2026-11-19

**[Balakrishna2007]** [V-meta] Balakrishna, R., Ben-Akiva, M., Koutsopoulos, H.N. (2007). Offline calibration of dynamic traffic assignment: Simultaneous demand-and-supply estimation. *Transportation Research Record* 2003, 50–58. DOI 10.3141/2003-07 (Crossref record and abstract read). The abstract describes calibrating a simulation-based DTA model's demand and supply inputs against sensor data as a stochastic nonlinear minimization, and says the simultaneous approach beat the sequential one (supply first, then demand with supply fixed) in accuracy and computation on a Los Angeles case study with DynaMIT. Supports: a simulator in the loop of a demand fit. The scale and method (dynamic, simultaneous, general optimizer) differ from ours.
Links: Offline Calibration of Dynamic Traffic Assignment → https://doi.org/10.3141/2003-07 · checked 2026-11-19

**[Spall1992]** [V-meta] Spall, J.C. (1992). Multivariate stochastic approximation using a simultaneous perturbation gradient approximation. *IEEE Transactions on Automatic Control* 37(3), 332–341. DOI 10.1109/9.119632 (Crossref record only). The source of SPSA named in the calibration papers here. Title only; the paper was not read and no claim from it is used.
Links: Multivariate stochastic approximation using a simultaneous perturbation gradient approximation → https://doi.org/10.1109/9.119632 · checked 2026-11-19

**[Antoniou2015]** [V-meta] Antoniou, C., Lima Azevedo, C., Lu, L., Pereira, F., Ben-Akiva, M. (2015). W-SPSA in practice: Approximation of weight matrices and calibration of traffic simulation models. *Transportation Research Part C* 59, 129–146. DOI 10.1016/j.trc.2015.04.030 (Crossref record; no abstract found for this version). The abstract of the earlier conference version, *Transportation Research Procedia* 7, 233–253, DOI 10.1016/j.trpro.2015.06.013, was read through OpenAlex: W-SPSA is more efficient than SPSA when variables (sensor readings, OD flows) are unevenly correlated, it needs a weight matrix, and it is demonstrated with a DTA model in Singapore and a microscopic simulator in Portugal. Supports: SPSA-type calibration of OD flows against a microscopic simulator. The journal version's content was not read.
Links: W-SPSA in practice → https://doi.org/10.1016/j.trc.2015.04.030 · checked 2026-11-19

**[Lu2015]** [V-meta] Lu, L., Xu, Y., Antoniou, C., Ben-Akiva, M. (2015). An enhanced SPSA algorithm for the calibration of Dynamic Traffic Assignment models. *Transportation Research Part C* 51, 149–166. DOI 10.1016/j.trc.2014.11.006 (Crossref record; no abstract found). Title only. Listed as the SPSA variant most often paired with [Antoniou2015]; no claim from it is used.
Links: An enhanced SPSA algorithm for the calibration of Dynamic Traffic Assignment models → https://doi.org/10.1016/j.trc.2014.11.006 · checked 2026-11-19

**[Antoniou2016]** [V-meta] Antoniou, C., Barceló, J., Breen, M., Bullejos, M., Casas, J., Cipriani, E., and others (2016). Towards a generic benchmarking platform for origin–destination flows estimation/updating algorithms: Design, demonstration and validation. *Transportation Research Part C* 66, 79–98. DOI 10.1016/j.trc.2015.08.009 (Crossref record; this entry names only the first six authors). Abstract not read from a primary record. A search-engine summary of it says OD flows are generally unobservable on real networks outside closed highways, which makes estimators hard to evaluate, and that the paper proposes a synthetic test bed on which algorithms are compared; that summary is unconfirmed. Supports only the point that the true OD matrix is unobserved outside synthetic tests.
Links: Towards a generic benchmarking platform → https://doi.org/10.1016/j.trc.2015.08.009 · checked 2026-11-19

**[Toledo2013]** [V-meta] Toledo, T., Kolechkina, T. (2013). Estimation of dynamic origin–destination matrices using linear assignment matrix approximations. *IEEE Transactions on Intelligent Transportation Systems* 14(2), 618–626. DOI 10.1109/TITS.2012.2226211 (Crossref record; abstract read through OpenAlex). The abstract describes offline estimation of dynamic OD matrices from counts on some links and historical demand, using linear approximations of the assignment matrix with iterative algorithms and the mesoscopic simulator Mezzo for network loading, tested on a Stockholm network. Supports: iterating a count fit with assignment matrices taken from a simulator, with historical demand as an input. The abstract reports no convergence or prior-weight findings.
Links: Estimation of Dynamic Origin–Destination Matrices Using Linear Assignment Matrix Approximations → https://doi.org/10.1109/TITS.2012.2226211 · checked 2026-11-19

**[Frederix2013]** [V-meta] Frederix, R., Viti, F., Tampère, C.M.J. (2013). Dynamic origin–destination estimation in congested networks: theoretical findings and implications in practice. *Transportmetrica A: Transport Science* 9(6), 494–513. DOI 10.1080/18128602.2011.619587 (Crossref record; abstract read through OpenAlex). The abstract says bi-level dynamic OD estimation linearizes the OD-to-link-flow relationship; one type of linearization implicitly assumes separable link flows and "can lead to biased results when dealing with congested networks"; congestion also creates local minima in the objective, from misreading detector information. Supports: taking assignment proportions from a congested simulation is a known source of bias and local minima. It gives no remedy that applies to a static fit.
Links: Dynamic origin–destination estimation in congested networks → https://doi.org/10.1080/18128602.2011.619587 · checked 2026-11-19

**[Cipriani2011]** [V-meta] Cipriani, E., Florian, M., Mahut, M., Nigro, M. (2011). A gradient approximation approach for adjusting temporal origin–destination matrices. *Transportation Research Part C* 19(2), 270–282. DOI 10.1016/j.trc.2010.05.013 (Crossref record; no abstract found). Title only: a gradient approximation for adjusting temporal OD matrices. No claim from it is used.
Links: A gradient approximation approach for adjusting temporal origin–destination matrices → https://doi.org/10.1016/j.trc.2010.05.013 · checked 2026-11-19

**[Marzano2008]** [V-meta] Marzano, V., Papola, A., Simonelli, F. (2008). Effectiveness of origin-destination matrix correction procedure using traffic counts. *Transportation Research Record* 2085, 57–66. DOI 10.3141/2085-07 (Crossref record and abstract read). The abstract says that, in laboratory experiments, count-based OD correction is generally not effective because independent link flows are fewer than OD unknowns; good correction is obtained when equations outnumber unknowns; and within-day dynamic settings can restore the balance. Supports: a count fit with many more OD pairs than counted links is under-determined, so a good fit at counted links says little about the matrix. The strongest source here for point (d).
Links: Effectiveness of Origin-Destination Matrix Correction Procedure Using Traffic Counts → https://doi.org/10.3141/2085-07 · checked 2026-11-19

**[Marzano2009]** [V-meta] Marzano, V., Papola, A., Simonelli, F. (2009). Limits and perspectives of effective O–D matrix correction using traffic counts. *Transportation Research Part C* 17(2), 120–132. DOI 10.1016/j.trc.2008.09.001 (Crossref record; no abstract found). Title only. It is probably the journal version of [Marzano2008], which is unconfirmed. No claim from it is used.
Links: Limits and perspectives of effective O–D matrix correction using traffic counts → https://doi.org/10.1016/j.trc.2008.09.001 · checked 2026-11-19

**[DaganzoSheffi1977]** [V-meta] Daganzo, C.F., Sheffi, Y. (1977). On stochastic models of traffic assignment. *Transportation Science* 11(3), 253–274. DOI 10.1287/trsc.11.3.253 (Crossref record and abstract read 2026-11-16: authors, title, volume, issue, pages, date). The abstract formalizes stochastic user equilibrium as an extension of Wardrop's criterion, derives route-choice probabilities from postulates of driver behavior, criticizes Dial's logit loading for heavily overlapping routes and proposes the probit alternative. The paper itself was not opened; its content as used here (perceived link times normal with variance proportional to the measured time, Monte Carlo loading) is read in [Sheffi1985] ch. 11, which credits this paper with the probit loading model. Cited in `crates/sim/src/route.rs` and `tools/lib/assign.ts` for the route-choice model.
Links: On stochastic models of traffic assignment → https://doi.org/10.1287/trsc.11.3.253 · checked 2026-11-16

**[Sheffi1985]** [V] Sheffi, Y. (1985). *Urban Transportation Networks: Equilibrium Analysis with Mathematical Programming Methods*. Prentice-Hall, Englewood Cliffs, NJ. Full text posted by the author at https://sheffi.mit.edu/book/urban-transportation-networks (PDF downloaded and read 2026-11-16, ch. 11). Read and used: section 11.2, probit-based loading. The perceived travel time on link a is normal with mean the measured time and variance β t_a (eq. 11.12), where β is the variance of the perceived time over a segment of unit travel time and non-overlapping segments are perceived independently; a route's perceived time is the sum over its links, so its variance is β times its measured time and routes sharing links are correlated (eqs. 11.13 to 11.14c). The normal can be truncated at zero. The loading algorithm samples every link's perceived time once per iteration and assigns each origin-destination flow to its shortest path on that sample, averaging over iterations (ch. 11.2, Algorithm). Worked example: two non-overlapping routes of 5 and 10 minutes have a choice probability Φ(−5 / √(15β)), 0.90 for the shorter at β = 1 (eqs. 11.20a, b). The book's examples set β = 1 for illustration only; it gives no value for urban street networks. Section 11.4 attributes Monte Carlo loading on a discrete-uniform link-time distribution to Burrell (1968, *Proceedings, 4th International Symposium on the Theory of Road Traffic Flow*, Karlsruhe), which was not read and is not cited separately. Used for `ROUTE_DISPERSION_S` (crates/sim/src/params.rs), `route::Perceived`, validation cases r1 to r6 and the probit loading of `tools/lib/assign.ts`.
Links: Urban Transportation Networks: Equilibrium Analysis with Mathematical Programming Methods → https://sheffi.mit.edu/book/urban-transportation-networks · checked 2026-11-16

**[Spiess1990]** [V-meta] Spiess, H. (1990). Technical Note—Conical Volume-Delay Functions. *Transportation Science* 24(2), 153–158. DOI 10.1287/trsc.24.2.153 (Crossref record and abstract read 2026-11-12). The abstract calls the BPR volume-delay functions "widely used" and proposes conical functions as an alternative; the paper was not opened. Cited only for the existence and wide use of the BPR form, travel time = free-flow time x (1 + alpha (volume / capacity)^beta). The values alpha 0.15 and beta 4 used in `tools/lib/assign.ts` are the commonly quoted ones and were not read in a source: they are labeled ASSUMPTION wherever used. The original Bureau of Public Roads *Traffic Assignment Manual* (1964) was not found in Crossref and is not cited.
Links: Technical Note—Conical Volume-Delay Functions → https://doi.org/10.1287/trsc.24.2.153 · checked 2026-11-16

**[ITE-TGM11]** [V-partial] Institute of Transportation Engineers (2021). *Trip Generation Manual, 11th Edition.* ITE, Washington, DC. ISBN 978-1-7345078-7-4. Released September 2021 (TRID 1886990; ITE and Wisconsin DOT pages seen via search). Confirmed as the current edition as of the search; no newer edition was seen. The manual is paid and its rates were not read, so none are quoted. The README's per-worker and per-job daily trip rates are not taken from it.

**[PBC-TripRates2022]** [V] Palm Beach County (Florida), Engineering and Public Works, Traffic Division. *Palm Beach County Trip Generation Rates*, "updated with ITE TGM 11th Edition", updated 2022-07-25. `https://discover.pbc.gov/engineering/traffic/PDF/Traffic%20Documents/Trip_Generation_Rates.pdf` (downloaded and read 2026-11-13, HTTP 200). A county rate sheet that restates rates of [ITE-TGM11]; the manual itself was not read. Read in the table: Single Family Detached (ITE code 210), per dwelling unit, 10 trips a day, AM peak hour 0.70 (26% in, 74% out), PM peak hour 0.94 (63% in, 37% out). Used only as a plausibility check of local trip ends (0.35 departures per dwelling in the PM peak hour), not as a model parameter.
Links: Palm Beach County Trip Generation Rates → https://discover.pbc.gov/engineering/traffic/PDF/Traffic%20Documents/Trip_Generation_Rates.pdf#page=1 · checked 2026-11-16

**[FHWA-TMG2022]** [V-partial] Federal Highway Administration (2022). *Traffic Monitoring Guide.* Office of Highway Policy Information, December 2022. fhwa.dot.gov/policyinformation/tmguide/2022_TMG.pdf. The report and its date were seen in search results; the PDF was not opened. FHWA's traffic-data highlights page defines K-factor as the share of AADT in the design hour (K-30, K-50, K-100 are the 30th, 50th and 100th highest hours as a percentage of AADT) and DDHV = AADT × K × D. The pocket guide is FHWA-PL-18-027 (August 2018). **The 0.08–0.10 urban-arterial K range and the 0.09 value used in the README were not found in any source opened** (the HCM 7th ed. is [HCM7], DOI 10.17226/26432, now Crossref-confirmed; its K values were not read).
Links: Traffic Monitoring Guide → https://www.fhwa.dot.gov/policyinformation/tmguide/2022_TMG.pdf#page=257 · checked 2026-11-16

**[OaklandTMC]** [V] City of Oakland, OakDOT. *Annual Multi-Modal Counts, Raw Data* (dataset amtg-eh64). `https://data.oaklandca.gov/d/amtg-eh64`, file OaklandTurningMovementCounts.zip (about 35 MB). Confirmed by the Socrata metadata API on 2026-11-11 (name, attribution OakDOT, file size). Description: annual bicycle and pedestrian count program begun September 2011. No license field was checked beyond the README's note. Re-read 2026-11-14 (HTTP 200): the four PM peak counts at Telegraph Ave and Alcatraz Ave total 3,207 and 3,319 vehicles entering (2018-09-11 and 2018-09-12), 3,130 (2019-09-10) and 2,827 (2021-09-29); at Market St and 55th St 1,896, 2,043, 1,846 and 1,765. Both fall, 2021 being a pandemic-affected year.
Links: Annual Multi-Modal Counts, Raw Data → https://data.oaklandca.gov/City-Government/Annual-Multi-Modal-Counts-Raw-Data/amtg-eh64 · checked 2026-11-16

**[OakDOTClaremontSpeed2026]** [V] City of Oakland, OakDOT (2026). The speed camera program lists a posted limit of 30 mph on Claremont Avenue between Hillegass and College avenues. The September 30 inspection at 5995 Claremont Avenue includes a photograph of the southbound 30 mph sign (pp. 7–8). The January 14 to February 21 camera report lists 30 mph in both directions and gives separate mean speeds for all passing traffic, 31 mph southbound and 28 mph northbound.
Links: Posted limits by location → https://www.oaklandca.gov/Public-Safety-Streets/Traffic-Safety/Speed-Safety-Cameras-Pilot-Program/Speed-Safety-Cameras-Background-Frequently-Asked-Questions · September field photograph, PDF p. 8 → https://www.oaklandca.gov/files/assets/city/v/1/transportation/documents/traffic-safety/speed-safety-cameras/oakland-pm-form-september-2026-reduced.pdf#page=8 · Initial speed camera report → https://www.oaklandca.gov/Public-Safety-Streets/Traffic-Safety/Speed-Safety-Cameras-Pilot-Program/Oakland-Speed-Safety-Cameras-Initial-Report-11426-22126 · checked 2026-11-18

**[OakDOT53rdGaskill2022]** [V] City of Oakland, OakDOT. *City Council's Traffic Safety Earmark & Discretionary Projects*. The District 1 installation record dates the all-way stop at 53rd and Gaskill streets to November 2022. Both streets are designated neighborhood bike routes.
Links: District 1 stop sign installations → https://www.oaklandca.gov/Public-Safety-Streets/Traffic-Safety/Traffic-Safety-Earmark-Projects · checked 2026-11-18

**[CaltransAADT]** [V] California Department of Transportation. *Annual Average Daily Traffic (AADT)*, ArcGIS FeatureServer layer 0. `https://caltrans-gis.dot.ca.gov/arcgis/rest/services/CHhighway/Traffic_AADT/FeatureServer/0`. Service metadata read on 2026-11-11: AADT is the annual total divided by 365, and the count year runs from 1 October to 30 September. Each year's vintage was not recorded here; the README uses the 2023-24 count year.
Links: Annual Average Daily Traffic (AADT) → https://caltrans-gis.dot.ca.gov/arcgis/rest/services/CHhighway/Traffic_AADT/FeatureServer/0 · checked 2026-11-16

**[CaltransRampADT]** [V] California Department of Transportation, Traffic Operations, Traffic Census Program. *Ramp Volumes on the California State Freeway System, District 4* (annual xlsx workbooks of ramp ADT by route and postmile). Index page `https://dot.ca.gov/programs/traffic-operations/census`; files `https://dot.ca.gov/-/media/dot-media/programs/traffic-operations/documents/census/2021/d04-ramp-adt-2021-a11y.xlsx` (publication years 2012-2021) and `.../2024/2024-d4-ramp-adt-a11y.xlsx` (2015-2024). Downloaded and read on 2026-11-11 (HTTP 200; SR-24 rows at PM R3.064-R3.360 checked). Ramp ADT, not AADT: column values are the count-year ADT; the Claremont and Telegraph ramps only carry a 2012 value in these files. Re-read 2026-11-14 (both workbook URLs answer a range request with HTTP 206; the values are the ones in the local extract): SR-24 and SR-13 ramp rows with two counts at least three years apart change by -2.1 to +1.0% a year (eight rows: Grove-52nd St eastbound off 15,900 in 2012 to 15,200 in 2019 and westbound on 19,400 to 18,300; SR-24 westbound off to Route 13 4,350 in 2012 to 3,850 in 2024; Caldecott Lane on 1,500 in 2019 to 1,350 in 2024; Route 13 northbound off to Route 24 16,800 in 2012 to 17,800 in 2024), median -0.8% a year, no consistent sign.
Links: Ramp Volumes on the California State Freeway System, District 4 → https://dot.ca.gov/-/media/dot-media/programs/traffic-operations/documents/census/2021/d04-ramp-adt-2021-a11y.xlsx · 2012 to 2021 workbook → https://dot.ca.gov/-/media/dot-media/programs/traffic-operations/documents/census/2021/d04-ramp-adt-2021-a11y.xlsx · 2015 to 2024 workbook → https://dot.ca.gov/-/media/dot-media/programs/traffic-operations/documents/census/2024/2024-d4-ramp-adt-a11y.xlsx · Traffic Census Program index → https://dot.ca.gov/programs/traffic-operations/census · checked 2026-11-16

**[CaltransPeMS]** [V-partial] California Department of Transportation. *Performance Measurement System (PeMS), Data Clearinghouse*. District 4 station metadata (`d04_text_meta_<date>.txt`) and station-hour files (`d04_text_station_hour_<YYYY>_<MM>.txt.gz`); a free account is needed to download them. Page `https://pems.dot.ca.gov/?dnode=Clearinghouse` read 2026-12-07 (HTTP 200): the five-minute station files carry Timestamp (`MM/DD/YYYY HH24:MI:SS`), Station, District, Freeway #, Direction of Travel, Lane Type (codes CD, CH, FF, FR, HV, ML, OR), Station Length, Samples, % Observed ("percentage of individual lane points at this location that were observed rather than imputed"), Total Flow, Avg Occupancy and Avg Speed, then repeating per-lane fields. Not confirmed: the page describes the five-minute files, not the station-hour or text metadata files. The hourly layout is assumed to repeat the station-level fields, and the tab-separated, headered metadata layout was taken from a public R reader (`https://rdrr.io/github/clarkfitzg/traffic/src/R/pems.R`). `tools/lib/pems.ts` reads metadata columns by header name and stops with the file and line on any line that does not fit.
Links: PeMS Data Clearinghouse → https://pems.dot.ca.gov/?dnode=Clearinghouse · checked 2026-12-07

**[CHRCO-EIR2014]** [V] LSA Associates for the City of Oakland (August 2014). *Children's Hospital and Research Center Oakland Campus Master Plan Project, Draft Environmental Impact Report*, SCH 2013072058; transportation analysis by Fehr & Peers. Main volume `https://www.oaklandca.gov/files/assets/city/v/1/planning-amp-building/documents/dp/ceqa/2011-present/childrens-hospital-draft-environmental-impact-report.pdf` and Appendix C (transportation data, 533 pages) `.../childrens-hospital-draft-environmental-impact-report-appendix-c.pdf`; CEQAnet record `https://ceqanet.lci.ca.gov/2013072058`. Both PDFs downloaded and read on 2026-11-13 (HTTP 200). Read in the source: section IV.D lists 21 study intersections and says counts were taken on weekdays in September and November 2013, 7 to 9 AM and 3 to 6 PM, with signal timing from the City (pp. 259, 276); Table IV.D-8 gives existing delay and LOS (SR 24 ramps and 52nd St side-street stop control, LOS F in the PM peak; Shattuck Ave and 52nd St 36.0 s, LOS D). Appendix C holds the count sheets (All Traffic Data, Thursday 2013-09-19) with 15-minute and peak-hour turning movements, and the Synchro 8 worksheets. The figures used in `data/demand/rockridge.intersection-counts.json` are the peak-hour totals of those sheets, checked against the "Existing PM" worksheet at Shattuck Ave and 52nd St (eastbound U 40, left 302, through 913, right 172). The same worksheet gives the signal there: cycle 110 s, eastbound left protected with 33.5 s of green, eastbound through 57.2 s, westbound through 27.6 s, northbound 34.9 s, southbound 25.4 s, one left lane and three through lanes eastbound. Re-read 2026-11-14 (HTTP 200, `pdftotext` of the appendix): the same worksheet lists the phases as EB left 7 (33.5 s), EB through 4 (57.2 s), WB left 3 (3.9 s), WB through 8 (27.6 s), NB 5 and 2 (34.9 s), SB 6 (25.4 s), so the eastbound through has 57.2 s and the westbound 27.6 s and the two run together for part of the cycle (lead-lag). The AM worksheet gives cycle 90 s, EB through 37.7 s, WB through 19.4 s. Other 'Existing PM' worksheets read the same day (actuated green G, cycle): 55th St & Shattuck Ave 80 s (55th 29.0 s, Shattuck 43.0 s); 55th St & Telegraph Ave 90 s (55th 27.4 s, Telegraph 53.6 s); MLK Way & 52nd St 100 s (52nd 25.2 s); Telegraph Ave & 52nd St/Claremont Ave 100 s (52nd EB split phase 4.6 s, Claremont WB split phase 16.9 s, Telegraph NB 51.2 s and SB 65.0 s).
Links: Children's Hospital and Research Center Oakland Campus Master Plan Project, Draft Environmental Impact Report → https://www.oaklandca.gov/files/assets/city/v/1/planning-amp-building/documents/dp/ceqa/2011-present/childrens-hospital-draft-environmental-impact-report.pdf#page=302 · counts method, PDF p. 296 → https://www.oaklandca.gov/files/assets/city/v/1/planning-amp-building/documents/dp/ceqa/2011-present/childrens-hospital-draft-environmental-impact-report.pdf#page=296 · Appendix C count sheet, Shattuck Ave and 52nd St, PDF p. 11 → https://www.oaklandca.gov/files/assets/city/v/1/planning-amp-building/documents/dp/ceqa/2011-present/childrens-hospital-draft-environmental-impact-report-appendix-c.pdf#page=11 · Appendix C worksheets, Existing PM, PDF p. 27 → https://www.oaklandca.gov/files/assets/city/v/1/planning-amp-building/documents/dp/ceqa/2011-present/childrens-hospital-draft-environmental-impact-report-appendix-c.pdf#page=27 · CEQAnet record → https://ceqanet.lci.ca.gov/2013072058 · checked 2026-11-16

**[SafewayCollege-DEIR2011]** [V] City of Oakland (July 1, 2011). *Safeway Shopping Center, College and Claremont Avenues, Draft Environmental Impact Report*, File ER09-0006, SCH 2009112008; transportation analysis by Fehr & Peers. `https://www.oaklandca.gov/files/assets/city/v/1/planning-amp-building/documents/dp/ceqa/2011-present/college-avenue-safeway-deir_2024-05-10-203917_bvqg.pdf` (67 MB; downloaded and read 2026-11-13, HTTP 200); CEQAnet record `https://ceqanet.lci.ca.gov/2009112008`. Read in the source: section 4.3 lists 15 study intersections, counted on Tuesday 2010-03-16 from 4 to 7 PM (weekday peak hour 5:15 to 6:15 PM) and on a Saturday; queues that did not clear were added to the counts at Ashby Ave and College Ave, Ashby Ave and Claremont Ave (eastbound) and Alcatraz Ave and College Ave (northbound and southbound) to give demand volumes (p. 4.3-14). The appendix holds the count diagrams (National Data & Surveying Services) and the Synchro 7 "Existing PM Peak Hour" worksheets with volumes, cycle lengths and greens. The figures used are the worksheet volumes; the count diagram of the SR 24 off-ramp at Clifton St (ramp approach 442 left, 108 through, 67 right) matches its worksheet. No AM count. Table 4.3-19 (bus corridor travel times) is computed from Synchro delays, not measured, and is not used. Re-read 2026-11-14 (HTTP 200, `pdftotext`): the 'Existing PM Peak Hour' Synchro 7 worksheets give cycle and actuated green G (s) for Ashby Ave & Claremont Ave 100 s (Ashby 50.5, Claremont legs 17.0 and 17.5 split); Alcatraz Ave & Telegraph Ave 95 s (Alcatraz 31.9); SR 24 EB off-ramp & Claremont Ave 80 s (off-ramp 52.0, Claremont 21.0); Highway 24 WB on-ramp & Claremont Ave 80 s (on-ramp 25.0, Claremont 47.0); College Ave & Claremont Ave 110 s (College 41.0, Claremont legs 19.0 split); and for Ashby Ave & College Ave 95 s (Ashby 46.0), Alcatraz Ave & College Ave 80 s (Alcatraz 29.0), Miles Ave & College Ave 80 s (Miles 19.0), Shafter Ave & College Ave 80 s (Shafter 22.0) and Manila Ave & College Ave 60 s (College 22.0). Round 23 tried these worksheets as observed plans (PM peak; 14 signals, 17 observations) and kept none: the Claremont Ave group (four signals) and the Telegraph Ave and west group (five) moved through cars, shares or the Telegraph Ave travel time without a gain in count stations beyond the seed noise, and the College Ave group (five) added nothing (record, round 23). Re-read 2026-11-14 (PDF page 482 of 1,409, rendered and read): the Ashby Ave & Claremont Ave 'Existing PM Peak Hour' worksheet codes the westbound right turn (239 vph, 252 adjusted, 38 removed as right turn on red) inside the single westbound lane group of 890 vph (lane configuration glyph left-through-right, no separate right-turn lane or Free turn type), so the report treats those vehicles as part of the signalized approach; OSM maps a one-way `primary_link` (way 435129990) from Ashby Ave to Claremont Ave. The count is a count of vehicles that make the turn, by either path. Re-read 2026-11-15 (same URL, HTTP 200, `pdftotext -layout`): the 'Existing PM Peak Hour' worksheet of intersection 9 (College Ave & Claremont Avenue, described as College Avenue/Claremont Avenue/62nd Street) runs four phases in its 110 s actuated cycle: phase 1, 62nd St eastbound (EBL2 to EBR2, 62 vph, lane group 65 vph), actuated green 15.0 s, clearance 3.0 s; phases 2 and 6, College Ave northbound and southbound, 41.0 s, clearance 5.0 s; phases 3 and 4, Claremont Ave northeastbound and southwestbound as split phases, 19.0 s each, clearance 4.0 s; sum of lost time 16.0 s, HCM average control delay 61.5 s (LOS E), v/c 0.82. Table 4.3-5 lists the same intersection at 61.5 s in the weekday PM peak hour; the delays are computed from the counts, not measured.
Links: Safeway Shopping Center, College and Claremont Avenues, Draft Environmental Impact Report → https://www.oaklandca.gov/files/assets/city/v/1/planning-amp-building/documents/dp/ceqa/2011-present/college-avenue-safeway-deir_2024-05-10-203917_bvqg.pdf#page=481 · demand volumes, section 4.3, PDF p. 128 → https://www.oaklandca.gov/files/assets/city/v/1/planning-amp-building/documents/dp/ceqa/2011-present/college-avenue-safeway-deir_2024-05-10-203917_bvqg.pdf#page=128 · CEQAnet record → https://ceqanet.lci.ca.gov/2009112008 · checked 2026-11-16

**[CCA-Transport2020]** [V] Fehr & Peers for Urban Planning Partners (December 21, 2020). *CCA Oakland Campus Project: Non CEQA Elements*, draft memorandum WC19-3574; Attachment I ("Non-CEQA Transportation Analysis") of the City of Oakland Planning Commission case file PLN20141 / ER19003 (California College of the Arts, 5212 Broadway); the file name carries the date 10.16.2024. `https://www.oaklandca.gov/files/assets/city/v/1/public-meetings/planning-commission/2024/item-1-attachment-i-cca-at-5212-broadway-case-file-pln20141-pln20141pudf-01.-er19003-nonceqa-transportation-10.16.2024.pdf` (147 pages; downloaded and read 2026-12-07, HTTP 200, `pdftotext -layout`, Figure 3 rendered with `pdftoppm`). Read in the source: the existing condition uses "multimodal traffic counts collected on Tuesday, January 29, 2019 (Figures 3 and 4)" (PDF p. 5). Figure 3, "Existing Conditions Peak Hour Intersection Traffic Volumes" (PDF p. 31), gives AM and PM turning volumes at six study intersections along Broadway: Broadway Terrace, Clifton St, College Ave, Coronado Ave, 51st St / Pleasant Valley Ave and the project driveway on Clifton St. The memo does not name the peak hours. The volumes balance exactly between adjacent intersections along Broadway in both periods, so they were smoothed along the corridor. Clifton St is drawn with a stop sign. A separate diversion analysis gives peak-hour turning movements at Thomas Ave / Broadway Terrace, Thomas Ave / Monroe Ave, Broadway / Monroe Ave / Manila Ave, Manila Ave / Bryant Ave and Bryant Ave / College Ave that "were collected using StreetLight Data, with data from Fall 2019 being used as the basis of the counts (current manual turning movement counts were not collected due to the on-going Covid-19 pandemic)" (PDF p. 23); those are model estimates, not counts.
Links: CCA Oakland Campus Project, Non CEQA Elements → https://www.oaklandca.gov/files/assets/city/v/1/public-meetings/planning-commission/2024/item-1-attachment-i-cca-at-5212-broadway-case-file-pln20141-pln20141pudf-01.-er19003-nonceqa-transportation-10.16.2024.pdf#page=31 · count date, PDF p. 5 → https://www.oaklandca.gov/files/assets/city/v/1/public-meetings/planning-commission/2024/item-1-attachment-i-cca-at-5212-broadway-case-file-pln20141-pln20141pudf-01.-er19003-nonceqa-transportation-10.16.2024.pdf#page=5 · StreetLight estimates, PDF p. 23 → https://www.oaklandca.gov/files/assets/city/v/1/public-meetings/planning-commission/2024/item-1-attachment-i-cca-at-5212-broadway-case-file-pln20141-pln20141pudf-01.-er19003-nonceqa-transportation-10.16.2024.pdf#page=23 · checked 2026-12-07

**[BerkeleyClaremontQB2025]** [V] City of Berkeley (2025; the file name dates it 2025-10-23). *Claremont Quick Build* (Vision Zero slides, 11 pages, file name "Claremont QB - Pedestrian Safety Event"). `https://berkeleyca.gov/sites/default/files/documents/Claremont%20QB%20-%20Pedestrian%20Safety%20Event%20102325.pdf` (downloaded and read 2026-11-16, HTTP 200, `pdftotext -layout`). Read: "Existing Conditions" for Claremont Ave (the project runs from Russell St to the southern city limit): street width 56 feet curb to curb; traffic volumes about 10,400 a day (northbound 5,600, southbound 4,800); peak hourly volume northbound about 600 (15:30 to 16:30) and southbound about 400 (17:15 to 18:15); 85th percentile speed 31 to 34 mph each way; "Traffic & Speed Data collected 9/23/25 at three locations along the corridor". The slides note that Ashby Ave is under Caltrans jurisdiction, so the City cannot make quick-build changes at Claremont Ave and Ashby Ave without Caltrans review. The count locations are not named.
Links: Claremont Quick Build slides → https://berkeleyca.gov/sites/default/files/documents/Claremont%20QB%20-%20Pedestrian%20Safety%20Event%20102325.pdf · checked 2026-11-16

**[BerkeleyClaremontQB2026]** [V] City of Berkeley (2026-06-15). Presentation to the Claremont Elmwood Neighborhood Association (slides, 14 pages), linked from the City's "Claremont Quick Build" project page `https://berkeleyca.gov/your-government/our-work/capital-projects/claremont-quick-build`. `https://berkeleyca.gov/sites/default/files/Claremont%20Elmwood%20Neighborhood%20Association%20meeting%20June%2015%2C%202026.pdf` (downloaded and read 2026-11-16, HTTP 200, `pdftotext -layout`; slide 10 viewed as an image). Read: under "Claremont & Russell" the treatments "Added advance yield markings", "Daylighted intersection", "Curb extensions", "Hardened centerlines at intersections – with 'Yield to Ped' sign and median 'noses'", "Green bike tracks at Russell Bike Boulevard"; slide 10 has photos of Claremont Boulevard & Russell Street and Claremont Avenue & Russell Street. The slides do not state the stop control on each approach.
Links: Claremont Quick Build project page → https://berkeleyca.gov/your-government/our-work/capital-projects/claremont-quick-build · Neighborhood association slides, Claremont & Russell → https://berkeleyca.gov/sites/default/files/Claremont%20Elmwood%20Neighborhood%20Association%20meeting%20June%2015%2C%202026.pdf#page=9 · checked 2026-11-16

**[CaltransD4BikeNeeds2025]** [V] California Department of Transportation, District 4 (2025-07-01). *Caltrans Bay Area Bike Plan Update 2025, Appendix B – Location-Based Needs*. `https://dot.ca.gov/-/media/dot-media/district-4/documents/d4-office-transit-active-transportation-docs/2025-07-01/appendix-b-location-based-needs-list_edit-7-a11y.pdf` (downloaded and read 2026-11-16, HTTP 200, `pdftotext -layout`). Read: item Ala-13-NX04 (Alameda County, Route 13, Berkeley, Claremont Ave), "Explore simplifying intersection, removing slip lane and add missing crosswalk. Add green pavement markings to call attention to cyclists", Tier 2; item Ala-13-NC01, Domingo Ave to Caldecott Ln, a buffered Class II bike lane. Says there is a slip lane at Ashby Ave and Claremont Ave; gives no lane counts or turn rules.
Links: Appendix B – Location-Based Needs → https://dot.ca.gov/-/media/dot-media/district-4/documents/d4-office-transit-active-transportation-docs/2025-07-01/appendix-b-location-based-needs-list_edit-7-a11y.pdf · checked 2026-11-16

**[ACTC-LOS2014]** [V] Alameda County Transportation Commission (2014). *2014 Level of Service Monitoring Study*, results table "Tier 2 Arterials, AM and PM Peak Period (INRIX and Floating Car Surveys)", dated 2014-07-07. `https://www.alamedactc.org/wp-content/uploads/2018/12/2014LOS_Tier2_Arterial_AM_PM_20140707.pdf` (downloaded and read 2026-11-13). Average travel speed by segment and direction, PM peak period, for 2012 and 2014 with the method and sample size. Read: T13 Telegraph Ave northbound, 51st St to Russell St, 1.41 mi, floating car, 6 runs, 16.8 mph (2012) and 14.9 mph (2014); T16 southbound 16.0 and 16.9; T35 Shattuck Ave northbound, 51st St to Alcatraz Ave, 0.81 mi, 20.3 and 18.2; T38 southbound 13.2 and 18.5; T30 College Ave northbound, Miles Ave to Ashby Ave, 0.83 mi, INRIX, 15.9 and 15.5; T27 southbound 11.2 and 14.8. The report's main text (method, the hours of the peak period) was not read.
Links: 2014 Level of Service Monitoring Study → https://www.alamedactc.org/wp-content/uploads/2018/12/2014LOS_Tier2_Arterial_AM_PM_20140707.pdf#page=1 · checked 2026-11-16

**[ACTC-LOS2018]** [V] Alameda County Transportation Commission (2018). *2018 Level of Service Monitoring Report*, prepared by Iteris. `https://www.alamedactc.org/wp-content/uploads/2019/01/2018_ACTC_LOS_Monitoring_Report_FINAL.pdf` (21 MB; downloaded 2026-11-13). Appendix B, Table B-8 (Tier 2 arterials, PM peak period, commercial speed data) read: T13 Telegraph Ave northbound, 51st St to Russell St, 12.1 mph in 2016 (floating car, 6 runs) and 15.1 mph in 2018 (1,392 samples); T16 southbound 13.5 and 16.4; T30 College Ave northbound, Miles Ave to Ashby Ave, 10.0 (2016) and 9.4 (2018, 1,417 samples); T27 southbound 10.2 and 11.6; T35 Shattuck Ave northbound 16.4 and 16.4; T38 southbound 15.8 and 17.3. Only these rows and the table headers were read.
Links: 2018 Level of Service Monitoring Report → https://www.alamedactc.org/wp-content/uploads/2019/01/2018_ACTC_LOS_Monitoring_Report_FINAL.pdf#page=149 · checked 2026-11-16

**[ACTC-LOS2024]** [V] Alameda County Transportation Commission (April 2025). *2024 Performance Report* and its multimodal monitoring appendices: *Appendix A, Methodology* and *Appendix C, 2024 Level of Service Results*. `https://alamedactc.org/wp-content/uploads/2025/04/2024-Performance-Report.pdf`, `https://alamedactc.org/wp-content/uploads/2025/04/Appendix_A_Methodology.pdf`, `https://alamedactc.org/wp-content/uploads/2025/04/Appendix_C_LOS_Tables.pdf` (all three downloaded and read with `pdftotext` on 2026-12-07, HTTP 200). Appendix A: the 2024 cycle used INRIX XD probe speeds only (no floating-car runs), on Tuesdays to Thursdays between March 1 and May 31, 2024, outside school spring breaks, with the AM peak period 7:00 to 9:00 and the PM peak period 4:00 to 6:00. Appendix C gives each segment's length, sample count, average speed (mph) and LOS for 2022 and 2024 side by side. Read in Table C-10 (Tier 2 arterials, PM) and C-11 (AM), 2022 then 2024, PM / AM: T13 Telegraph Ave northbound, 51st St to Russell St, 1.41 mi, 17.6 and 17.7 / 20.3 and 18.6; T16 southbound 17.4 and 17.0 / 20.0 and 19.5; T35 Shattuck Ave northbound, 51st to Alcatraz Ave, 0.81 mi, 18.3 and 19.2 / 20.1 and 20.2; T38 southbound 17.4 and 17.9 / 20.8 and 21.4; T30 College Ave northbound, Miles Ave/SR 24 off-ramp to Ashby Ave, 0.83 mi, 12.2 and 13.7 / 15.6 and 16.0; T27 southbound 12.4 and 13.7 / 17.0 and 17.2; T29 College Ave northbound, Broadway/College Ave to Miles Ave, 0.61 mi, 13.1 and 14.7 / 17.0 and 18.0; T28 southbound 13.9 and 14.2 / 17.6 and 16.7; T218 Broadway northbound, College Ave to SR 24, 0.94 mi, 19.6 and 18.8 / 24.7 and 23.8; T323 southbound 23.1 and 22.7 / 24.5 and 23.5; T331 Claremont Ave, Ashby Ave to Telegraph Ave, 1.68 mi, 20.7 and 21.1 / 23.0 and 23.4; T228 Claremont Ave, Telegraph Ave to Ashby Ave, listed at 2.62 mi, 18.5 and 18.6 / 19.8 and 20.1. Table C-8 (Tier 1 arterials, PM) and C-9 (AM): A80 SR 13 Ashby Ave eastbound, Telegraph Ave to College Ave, 0.37 mi, 10.0 and 11.0 / 17.5 and 18.7; A71 westbound 14.4 and 15.9 / 17.2 and 18.2; A81 eastbound, College Ave to Domingo Ave, 0.52 mi, 10.2 and 12.1 / 19.0 and 20.2; A70 westbound 18.1 and 19.3 / 19.8 and 20.9. The appendices of the 2020 cycle (`https://www.alamedactc.org/wp-content/uploads/2021/05/2020_Multimodal_Monitoring_Report_Appendices.pdf`, read the same day) say that cycle was measured in fall 2020 instead of spring because of COVID-19.
Links: Appendix C, 2024 Level of Service Results → https://alamedactc.org/wp-content/uploads/2025/04/Appendix_C_LOS_Tables.pdf#page=42 · Tier 2 AM, PDF p. 59 → https://alamedactc.org/wp-content/uploads/2025/04/Appendix_C_LOS_Tables.pdf#page=59 · Tier 1 PM (Ashby Ave), PDF p. 26 → https://alamedactc.org/wp-content/uploads/2025/04/Appendix_C_LOS_Tables.pdf#page=26 · Tier 1 AM, PDF p. 35 → https://alamedactc.org/wp-content/uploads/2025/04/Appendix_C_LOS_Tables.pdf#page=35 · Appendix A, Methodology → https://alamedactc.org/wp-content/uploads/2025/04/Appendix_A_Methodology.pdf#page=1 · 2024 Performance Report → https://alamedactc.org/wp-content/uploads/2025/04/2024-Performance-Report.pdf · checked 2026-12-07

**[TelegraphCS2013]** [V] Community Design + Architecture and Fehr & Peers (2013-12-17). *Telegraph Avenue Complete Streets: Final Existing Conditions Memorandum*, to the City of Oakland and Alameda CTC. `https://oaklandca.s3.us-west-1.amazonaws.com/government/o/PWA/o/EC/s/TelegraphAvenue/oak044666.pdf` (downloaded and read 2026-11-13). Read: Table 7, bus operating speeds from automatic passenger counter data (January to March 2011), Line 1R northbound, 50th St to Alcatraz Ave, 12.1 mph in the AM and 12.0 mph in the PM peak hour (stops and dwell included, so a lower bound on car speed); Table 10, existing (2013) intersection delay by the 2010 HCM method from counts and City signal timing: Telegraph Ave and Alcatraz Ave 34 s in the PM peak (LOS C), Aileen St and SR 24 12 s, 56th St and SR 24 33 s, 55th St 6 s. These delays are computed, not measured. The memo notes 2013 volumes 5 to 10 percent below 2008 and 2009 counts.
Links: Telegraph Avenue Complete Streets: Final Existing Conditions Memorandum → https://oaklandca.s3.us-west-1.amazonaws.com/government/o/PWA/o/EC/s/TelegraphAvenue/oak044666.pdf#page=22 · Table 10, intersection delay, PDF p. 28 → https://oaklandca.s3.us-west-1.amazonaws.com/government/o/PWA/o/EC/s/TelegraphAvenue/oak044666.pdf#page=28 · checked 2026-11-16

---

## 5. Evidence on interventions

### 5.1 Low-traffic neighborhoods and modal filters

**[Cairns2002]** [V] Cairns, S., Atkins, S., Goodwin, P. (2002). Disappearing traffic? The story so far. *Proc. ICE – Municipal Engineer* 151(1), 13–22. DOI 10.1680/muen.2002.151.1.13.
Links: Disappearing traffic? The story so far → https://doi.org/10.1680/muen.2002.151.1.13 · checked 2026-11-16
The classic "traffic evaporation" paper. 63 cases (49 from the 1998 study plus 14), ten countries. Predicted traffic problems are often overstated, and drivers respond in more ways than planners assume.
**Caveat:** the explanations come largely from temporary closures, and the authors call them tentative.

**[Aldred2021]** [V] Aldred, R., Goodman, A. (2020). Low traffic neighbourhoods, car use, and active travel: evidence from the People and Places survey of Outer London active travel interventions. *Findings* (Nov 2020), DOI 10.32866/001c.17128 (Crossref; the venue is *Transport Findings*). Note the key year is 2021 but the paper is 2020. A follow-up exists: Aldred & Goodman (2021), *Findings*, DOI 10.32866/001c.21390.
Links: Low traffic neighbourhoods, car use, and active travel: evidence from the People and Places survey of Outer London active travel interventions → https://doi.org/10.32866/001c.17128 · checked 2026-11-16
Reduced car ownership and use, and more active travel, are found only where LTNs were introduced (mini-Holland, 2016–19). A self-reported survey.

**[Laverty2021]** [V] Laverty, A.A., Aldred, R., Goodman, A. (2021). The impact of introducing low traffic neighbourhoods on road traffic injuries. *Findings*, DOI 10.32866/001c.18330 (Crossref) (Waltham Forest, Stats19 2012–2019). Reported about a threefold decline in injuries inside the LTNs, relative to the rest of Waltham Forest and Outer London.
Links: The impact of introducing low traffic neighbourhoods on road traffic injuries → https://doi.org/10.32866/001c.18330 · checked 2026-11-16
Exact adjusted effect sizes were not read.

**[Goodman2021]** [V-meta] Goodman, A., Furlong, J., Laverty, A.A., Thomas, A., Aldred, R. (2021). Impacts of 2020 low traffic neighbourhoods in London on road traffic injuries. *Findings*, DOI 10.32866/001c.25633 (Crossref). Result numbers were not read.
Links: Impacts of 2020 low traffic neighbourhoods in London on road traffic injuries → https://doi.org/10.32866/001c.25633 · checked 2026-11-16

**[Thomas2024]** [V] Thomas, A., Aldred, R. (2024). Changes in motor traffic in London's Low Traffic Neighbourhoods and boundary roads. *Case Studies on Transport Policy* 15, 101124. DOI 10.1016/j.cstp.2023.101124. Open access.
Links: Changes in motor traffic in London's Low Traffic Neighbourhoods and boundary roads → https://doi.org/10.1016/j.cstp.2023.101124 · checked 2026-11-16
Meta-analysis of monitoring data from 587 count locations in 46 schemes.
- Inside LTNs, traffic fell on average by 46.9%.
- Boundary roads changed little on average: 47% saw decreases and 53% increases.
- There was large variation between schemes.
**Use:** external context for the fixed-demand caveat. It reports the average change in motor traffic counted at London monitoring locations in a particular period. It is not a target for this simulator and not an expected Rockridge effect: no transfer argument links London schemes to this area, and a local result that differs from the average neither validates nor invalidates the model. Its measure is observed all-traffic counts at monitoring locations; the app's headline counts distinct through cars that use any study-area side street in a modeled hour, so the two are not the same quantity.
**Caveat:** the study was commissioned by an advocacy charity, per press reports. The data are borough monitoring reports with no controlled design, and 50 further schemes were excluded for lack of data.

**[Verlinghieri2025]** [V-meta] Verlinghieri, E., Larrington-Spencer, H., Furlong, J., Aldred, R., Goodman, A. (2025). Can mixed-methods help us better understand congestion on Low Traffic Neighbourhood boundary roads? *Journal of Transport Geography* 128, 104360. DOI 10.1016/j.jtrangeo.2025.104360 (Crossref). Combines sensor data and interviews, and shows that "congestion" is understood in several ways.
Links: Can mixed-methods help us better understand congestion on Low Traffic Neighbourhood boundary roads? *Journal of Transport Geography* 128, 104360 → https://doi.org/10.1016/j.jtrangeo.2025.104360 · checked 2026-11-16

**A 2023 Southwark natural experiment** (about −56% and −61% inside two LTNs, boundary roads mostly unchanged apart from one weekday increase) was seen in a search snippet (MRC Epidemiology Unit record). Authors and venue were not captured, so no entry is made.

**Simulation studies of LTNs and street redesign (pass 2, partly filled):**

**[Yin2023]** [V-meta] Yin, B., Diallo, A., Seregina, T., Coulombel, N., Liu, L. (2023). Evaluation of low-traffic neighborhoods and scale effects: The Paris case study. *Transportation Research Record* 2678(1), 88–101. DOI 10.1177/03611981231170130 (Crossref). Uses the multi-agent simulator MATSim, extended with park-and-walk and park-and-ride intermodality, to evaluate two scales of a driving-restriction zone. It finds limited modal shift for a small central zone (about 1.4% of trips shift cars to other modes for the whole-Paris scale) and emissions that rise far from a small zone. **Caveat:** the abstract is about a regional driving-restriction zone, a macro-scale policy, not street-level modal filters.
Links: Evaluation of low-traffic neighborhoods and scale effects: The Paris case study → https://doi.org/10.1177/03611981231170130 · checked 2026-11-16

**[Nieland2025]** [V-meta] Nieland, S., Krajzewicz, D., Weschke, J., Schuppan, J. (2025). Effects of street space redesign on travel demand in Berlin, Germany. *Lecture Notes in Mobility* (Springer), pp. 46–51. DOI 10.1007/978-3-031-85578-8_6 (Crossref). Couples an agent-based demand model with a microscopic traffic simulation for a baseline and a redesign scenario of an inner-city neighborhood. A short book chapter. A search snippet mentioned a "30% reduction in car traffic" and the use of SUMO, but **neither is confirmed** by the Crossref abstract, so neither is claimed here.
Links: Effects of street space redesign on travel demand in Berlin, Germany → https://doi.org/10.1007/978-3-031-85578-8_6 · checked 2026-11-16

**[Furlong2026]** [V-meta, preprint] Furlong, J., Fevyer, D., Berkoff, N., Armstrong, B., Laverty, A., Aldred, R., Verlinghieri, E., Goodman, A. (2026). Low Traffic Neighbourhoods in London: boundary road journey times and congestion. SSRN, DOI 10.2139/ssrn.6685379 (Crossref; a second SSRN record, 10.2139/ssrn.6795014, has the same title). Observational, not a simulation. The best-targeted evidence on boundary-road delay. Not peer reviewed, and the content was not read.
Links: Low Traffic Neighbourhoods in London: boundary road journey times and congestion → https://doi.org/10.2139/ssrn.6685379 · checked 2026-11-16

Still **not found:** a verified study that microsimulates an LTN with street-scale modal filters in SUMO or MATSim, or a Coimbra traffic-calming microsimulation or SUMO superblock paper (seen only as snippets in pass 1, not individually verified). The empirical results above remain the validation targets.

### 5.1b Rat-running and navigation-app cut-through (new in pass 2)

**[Cabannes2018]** [V-partial] Cabannes, T., Sangiovanni Vincentelli, M., Sundt, A., Signargout, H., Porter, E., Fighiera, V., Ugirumurera, J., Bayen, A. (2018). The impact of GPS-enabled shortest path routing on mobility: A game theoretic approach. *97th Annual Meeting of the Transportation Research Board*, paper 18-02304 (TRID 1495267). Author list and venue taken from search records (UC Berkeley ITS, TRID); no Crossref record exists. Frames the recent rise of "cut-through" traffic as an effect of routing apps and simulates the I-210 corridor in the LA basin with Aimsun. Full text not read; the Berkeley PDF found is a 2017 draft.

**[Cabannes2019]** [V-meta] Cabannes, T., Sangiovanni Vincentelli, M., Keimer, A., Bayen, A.M. (2019). Regrets in routing networks: Measuring the impact of routing apps on traffic. *ACM Transactions on Spatial Algorithms and Systems* 5(2), 1–19. DOI 10.1145/3325916 (Crossref). Introduces the "average marginal regret", a distance between an observed traffic state and user equilibrium computable from link flows and times, and tests it on app-usage models on three networks including the whole LA network. Useful for modeling what fraction of drivers follow shortest-path apps versus habitual routes.
Links: Regrets in routing networks: Measuring the impact of routing apps on traffic → https://doi.org/10.1145/3325916 · checked 2026-11-16

**[Macfarlane2019]** [V-meta, popular press] Macfarlane, J. (2019). When apps rule the road: The proliferation of navigation apps is causing traffic chaos. *IEEE Spectrum* 56(10), 22–27. DOI 10.1109/MSPEC.2019.8847586 (Crossref). A magazine article, not a peer-reviewed study. Content not read.
Links: When apps rule the road: The proliferation of navigation apps is causing traffic chaos → https://doi.org/10.1109/MSPEC.2019.8847586 · checked 2026-11-16

Not found: a peer-reviewed empirical measurement of app-induced cut-through volumes on residential streets.

**[NACTO-AAA2017]** [V] National Association of City Transportation Officials (2017, December). *Designing for All Ages & Abilities: Contextual Guidance for High-Comfort Bicycle Facilities*. Read 2026-11-12 in a copy hosted by the City of Little Rock, `https://www.littlerock.gov/media/3502/nacto_designing-for-all-ages-abilities.pdf` (nacto.org itself answered 403). It builds on the Urban Bikeway Design Guide. Quotes:
Links: Designing for All Ages & Abilities: Contextual Guidance for High-Comfort Bicycle Facilities → https://nacto.org/wp-content/uploads/2017/12/NACTO_Designing-for-All-Ages-Abilities.pdf#page=10 · checked 2026-11-16
- Facility-selection table, row "<= 20 mph", no centerline or single one-way lane: target maximum motor vehicle volume "<= 1,000 - 2,000" ADT, or "<= 500 - 1,500" ADT with "< 50 motor vehicles per hour in the peak direction at peak hour", gives a Bicycle Boulevard.
- Bicycle boulevard text: "Reduce motor vehicle volume by constructing diverters, prohibiting through traffic, or removing parking. The All Ages & Abilities condition is likely to be reached below approximately 1,000 - 1,500 vehicles per day or approximately 50 vehicles per hour per direction."
- Shared-roadway comfort: at 20 mph comfort drops above 1,000-2,000 vehicles a day; between 20 and 25 mph "especially when motor vehicle volume exceeds 1,000 - 1,500 ADT".
These are bicycle-comfort targets for a street, not a threshold for residents' livability and not a cut-through limit. The figures are daily volumes or per-direction peak-hour volumes, so a two-way hourly figure is a conversion (about 100 veh/h for 50 per direction). The Urban Bikeway Design Guide's own "1,500 preferred, 3,000 maximum" wording was seen only in search summaries and is not cited.

### 5.2 Traffic calming, speed and safety

**[Bunn2003]** [V] Bunn, F., Collier, T., Frost, C., Ker, K., Steinbach, R., Roberts, I., Wentz, R. (2003). Area-wide traffic calming for preventing traffic related injuries. *Cochrane Database of Systematic Reviews*, Issue 1, CD003110. DOI 10.1002/14651858.CD003110 (Crossref returns Bunn, Collier, Frost, Ker, Steinbach, Roberts, Wentz for the 2003 record, so Steinbach was missing from the earlier author list).
Links: Area-wide traffic calming for preventing traffic related injuries → https://doi.org/10.1002/14651858.CD003110 · checked 2026-11-16
Later update: 22 controlled before/after studies, injury crashes pooled rate ratio 0.85 (95% CI 0.75–0.96). Cochrane concluded that traffic calming "may reduce" death and injury, with more research needed. The updated version's authors and year were not captured. Cite the version you use.

**[Grundy2009]** [V] Grundy, C., Steinbach, R., Edwards, P., Green, J., Armstrong, B., Wilkinson, P. (2009). Effect of 20 mph traffic speed zones on road injuries in London, 1986–2006: controlled interrupted time series analysis. *BMJ* 339, b4469. DOI 10.1136/bmj.b4469.
Links: Effect of 20 mph traffic speed zones on road injuries in London, 1986–2006: controlled interrupted time series analysis → https://doi.org/10.1136/bmj.b4469 · checked 2026-11-16
Casualties fell by about 41.9% in zones (secondary reports), with no migration to adjacent roads (adjacent areas fell about 8%). The 41.9% figure was not read in the paper.
**Caveat:** these are signed 20 mph zones that mostly include physical calming.

**[Elvik2009]** [V] Elvik, R. (2009). *The Power Model of the relationship between speed and road safety: update and new analyses.* TØI Report 1034/2009, Institute of Transport Economics, Oslo. 115 studies, 526 estimates. Urban effects are smaller than rural effects.
A re-parameterization is in Elvik (2013), *Accident Analysis & Prevention* (doi 10.1016/j.aap.2012.07.012, seen as a repository filename; not read). An update is Elvik, Vadeby, Hels, van Schagen (2019), *AAP* 123, 114–122, DOI 10.1016/j.aap.2018.11.014 (Crossref); its text was blocked.

**Power model** (**Checked against:** FHWA-HRT-17-098 section 3, fhwa.dot.gov/publications/research/safety/17098/003.cfm, which reproduces Nilsson's equation and Table 18 of [Elvik2009]):

```
Crashes_after = Crashes_before * (v_after / v_before)^k
Nilsson original exponents:  injury crashes 2, severe (DSI) crashes 3, fatal crashes 4
Elvik 2009 best estimates, RURAL roads / freeways only:
  fatal accidents 4.1 (CI 2.9-5.3)     fatalities 4.6 (4.0-5.2)
  serious-injury accidents 2.6 (-2.7 to 7.9)   seriously injured 3.5 (0.5-5.5)
  slight-injury accidents 1.1 (0.0-2.2)         slightly injured 1.4 (0.5-2.3)
  all injury accidents 1.6 (0.9-2.3)            all injured 2.2 (1.8-2.6)
  property-damage-only accidents 1.5 (0.1-2.9)
```

- **The urban-road exponents were not obtained.** The FHWA page says the 2009 study gave separate rural and urban values, and that urban effects are smaller. For an urban neighborhood model, use Nilsson's 2/3/4 as a documented default and tag it as such, or fetch Table 18 or later tables from the TØI report.
- The earlier draft's "k higher for fatal than for injury crashes" is confirmed.

**[Tefft2013]** [V] Tefft, B.C. (2013). Impact speed and a pedestrian's risk of severe injury or death. *Accident Analysis & Prevention* 50, 871–878. DOI 10.1016/j.aap.2012.07.022 (Crossref). Abstract read via PubMed (PMID 22935347).
Links: Impact speed and a pedestrian's risk of severe injury or death → https://doi.org/10.1016/j.aap.2012.07.022 · checked 2026-11-16
For a pedestrian struck by a car or light truck (**Checked against:** the PubMed abstract, 2026-11-11; the figures in the earlier draft were correct):
- Severe injury (AIS 4+) risk: 10% at 17.1 mph, 25% at 24.9, 50% at 33.0, 75% at 40.8, 90% at 48.1.
- Death risk: 10% at 24.1 mph, 25% at 32.5, 50% at 40.6, 75% at 48.0, 90% at 54.6.
- Age shifts these: the death risk for a 70-year-old at any speed equals that of a 30-year-old struck 11.8 mph faster.
- **Do not mix with the AAA Foundation technical report** (Tefft 2011), which reports different, rounded figures: severe injury 10% at 16 mph and 50% at 31 mph; death 10% at 23 mph and 50% at 42 mph. The journal paper is the version to cite.
- The data are US crashes from 1994-1998 (standardized to 2007-2009 vehicles), so risk at a given speed may now be somewhat different, and the sample was small.
**Use:** the pedestrian severity curve for the safety score in the simulator. The endpoint is AIS 4+ and the input is the car's impact speed, which the simulator approximates by the car's speed at the crosswalk (ASSUMPTION: no impact is simulated). The score is a conditional severity, not a crash probability or an expected number of injuries.

**[Lubbe2022]** [V] Lubbe, N., Wu, D., Jeppsson, H. (2022). Safe speeds: fatality and injury risks of pedestrians, cyclists, motorcyclists, and car drivers impacting the front of another passenger car as a function of closing speed and age. *Traffic Safety Research* 2, 000006. DOI 10.55329/vfma7555 (Crossref). Open full text read (tsr.international).
Links: Safe speeds: fatality and injury risks of pedestrians, cyclists, motorcyclists, and car drivers impacting the front of another passenger car as a function of closing speed and age → https://doi.org/10.55329/vfma7555 · checked 2026-11-16
German in-depth accident data (GIDAS), weighted logistic regression, P = 1 / (1 + exp(-z)). Table 3, cyclists, at-least-serious injury (MAIS3+F): intercept -7.467, closing speed 0.079 per km/h, age 0.047 per year. At the median cyclist age of 39 this gives 10% risk at 43.5 km/h, matching the 44 km/h in the abstract. Our arithmetic for the other points at age 39: 25% at 57.4 km/h, 50% at 71.3, 75% at 85.2, 90% at 99.1. The pedestrian curve (Table 2, 10% at 29 km/h at age 46) is more severe than the cyclist curve; the paper ranks vulnerability drivers, motorcyclists, cyclists, pedestrians.
Limits: closing speed of a cyclist impacting the front of a car, German data, MAIS3+F (not AIS4+ as in [Tefft2013]); the cyclist and pedestrian curves are close for MAIS3+F and fatal injuries.
**Verification status (2026-11-15).** The abstract was re-read through the Crossref record: closing speed is "the relative speed between two crash partners", and the sample is crashes of pedestrians, cyclists, motorcyclists and car drivers "impacting the front of another passenger car (i.e. frontal impacts from the other car's perspective)". tsr.international did not resolve from the review session, so the full text was not available to confirm (a) how the relative speed is computed from the two vehicles' velocities, (b) which impact configurations the sample contains (rear, side, head-on), and (c) the Table 3 coefficients quoted above, which come from the earlier pass.
**Mapping used in the simulator (ASSUMPTION, not confirmed at the source).** Closing speed is the magnitude of the difference of the two velocity vectors at the conflict point, each velocity being speed along the movement's direction of travel (the circular mean of its entry and exit headings). Only node conflicts whose paths differ in direction by at least 30 degrees are scored; near-parallel paths and passes on a shared link are counted and reported as unsupported geometry, because a car passing a cyclist laterally is not shown to be the frontal-crash geometry of the sample. The 30-degree cutoff is ours.
**Use:** the cyclist severity curve for supported node encounters only, reported apart from the pedestrian curve and never added to it.

**Speed humps and diversion (pass 2):** a peer-reviewed before-after study of hump effects on volume and speed was again **not found**. What exists is practitioner evidence, none individually verified in detail:
- FHWA *Traffic Calming ePrimer*, Module 4 (highways.dot.gov/safety/speed-management/traffic-calming-eprimer). Seen via search: a database of hump sites suggests 25–27 mph as a reasonable 85th-percentile speed after installation, higher where pre-installation speeds were higher, and that speed reductions may shift traffic off the street. The page itself could not be parsed, so these figures are **unverified**.
- Iowa State (CTRE) evaluation of temporary speed humps and tables: lower speeds at and just downstream of the device, weaker effects upstream, and no volume reductions suggesting diversion on the test streets (search summary only; not read).
- Mixed local reports (Portland: about −130 vehicles/day with no increase on parallel streets; a Mira Mesa case with +34% volume on one street) came from a search summary of agency documents and cannot be cited without opening them.
So for the simulator: model speed reduction at humps as a local speed cap or comfort-speed target (a design choice, no source), and treat diversion as an emergent outcome of routing, not a parameter.
An older related item seen in Crossref: a 2019 *International Journal of Engineering* 32(12) paper, "Simulating the effect of speed humps on the U-turn traffic" (DOI 10.5829/ije.2019.32.12c.10; authors not returned; content not read), is a simulation study of humps but not on diversion.

### 5.3 Road diets, induced demand, signal retiming, bike lanes

**[Huang2002]** [V] Huang, H.F., Stewart, J.R., Zegeer, C.V. (2002). Evaluation of lane reduction "road diet" measures on crashes and injuries. *Transportation Research Record* 1784, 80–90. DOI 10.3141/1784-11 (Crossref confirms authors, year, venue and pages). The FHWA summary of this work is FHWA-HRT-04-082, titled "...and their effects on crashes and injuries".
Links: Evaluation of lane reduction "road diet" measures on crashes and injuries → https://doi.org/10.3141/1784-11 · checked 2026-11-16
FHWA-HRT-04-082 (HSIS data): about 6% fewer crashes at road diet sites compared with controls (confirmed in the FHWA-HRT-10-053 page, which says this earlier study found only 6% and no significant change in crash rates).

**[FHWA2010]** [V-partial] Federal Highway Administration (2010). *Evaluation of Lane Reduction "Road Diet" Measures on Crashes* (summary report), FHWA-HRT-10-053, June 2010, fhwa.dot.gov/publications/research/safety/10053. The title, number, date and findings were confirmed by search records of the FHWA page; the individual authors were **not confirmed** (the NCHRP 17-25 reanalysis team is named only in a secondary summary, so none is listed).
Links: Evaluation of Lane Reduction "Road Diet" Measures on Crashes → https://www.fhwa.dot.gov/publications/research/safety/10053/ · checked 2026-11-16
Empirical Bayes reanalysis of California and Washington sites plus Iowa small-community sites (45 sites per the Informational Guide's summary): Iowa about −47% total crashes, California/Washington about −19%, combined about −29%. It replaced the earlier HSIS result of about −6% [Huang2002].
Sites with higher traffic volumes showed lower crash reductions, so the effect may diminish with volume.
Other studies named in the appendix: Pawlovich et al. 2006 (Iowa, −25.2% crash frequency per mile) and Noyce et al. 2006 (Minnesota, −44% by EB). Both are known only from the guide's summary.

**[Duranton2011]** [V] Duranton, G., Turner, M.A. (2011). The fundamental law of road congestion: Evidence from US cities. *American Economic Review* 101(6), 2616–2652.
Links: The fundamental law of road congestion: Evidence from US cities → https://www.aeaweb.org/articles?id=10.1257/aer.101.6.2616 · checked 2026-11-16
Vehicle-km traveled rises roughly one-for-one with interstate lane-km. Little diversion from other road types. No evidence that transit affects VKT.
**Use:** a sanity check, not a neighborhood-scale model. Inform the "induced demand" toggle by applying elasticities near 1 to freeway-like capacity changes.

**[Hymel2019]** [V-meta] Hymel, K. (2019). If you build it, they will drive: Measuring induced demand for vehicle travel in urban areas. *Transport Policy* 76, 57–66. DOI 10.1016/j.tranpol.2018.12.006 (Crossref confirms title, venue and pages).
Links: If you build it, they will drive: Measuring induced demand for vehicle travel in urban areas → https://doi.org/10.1016/j.tranpol.2018.12.006 · checked 2026-11-16
The effect-size note ("a 1% lane-mile increase leads to about 1% more VMT, speeds returning to baseline within about five years") comes from an SSTI blog summary only, not from the paper, and is **unverified**.

**[Sunkari2004]** [V-partial] Sunkari, S. (2004). The benefits of retiming traffic signals. *ITE Journal* 74(4), 26–29. **Pass 2: Crossref has no record of this item (ITE Journal is not indexed), so the pass-1 search-only verification stands; tag [V-partial].** Related Crossref-confirmed item: Day, Brennan, Premachandra (2010), "Quantifying benefits of traffic signal retiming", Purdue (DOI 10.5703/1288284314250); content not read.
Per secondary summaries: delay reductions of 13–94% and fuel savings of 2–9% across U.S. and Canadian retiming projects, with a benefit/cost of about 40:1. The range is very wide, so use it as a bounds check, not a target.

**[Marshall2019]** [V] Marshall, W.E., Ferenchak, N.N. (2019). Why cities with high bicycling rates are safer for all road users. *Journal of Transport & Health* 13, article 100539. DOI 10.1016/j.jth.2019.03.004. **Correction:** the earlier pages "285–301" were wrong; Crossref gives article number 100539.
Links: Why cities with high bicycling rates are safer for all road users → https://doi.org/10.1016/j.jth.2019.03.004 · checked 2026-11-16
Twelve large US cities, 13 years. Safety is better with more protected and separated bike facilities. Intersection density is strongly associated with better safety. The authors reported no significant benefit from painted lanes.
**Caveat:** a cross-sectional ecological study, so it shows association, not an intervention effect.

**Bike-lane effects on motor-vehicle speed or delay (pass 2):**

**[Younes2024]** [V-meta] Younes, H., Andrews, C., Noland, R., Xia, J., Wen, S., Zhang, W., Metaxas, D., Von Hagen, L. (2024). The traffic calming effect of delineated bicycle lanes. *Journal of Urban Mobility* 5, 100071. DOI 10.1016/j.urbmob.2024.100071 (Crossref). Before-after study of a temporary bike lane at one Asbury Park, NJ intersection with computer-vision speed data on more than 9,000 vehicles. Per press summaries (not the paper): cones/delineators gave the largest speed reductions, paint-only lanes smaller ones. **Caveat:** one site, temporary installation, speeds not delay.
Links: The traffic calming effect of delineated bicycle lanes → https://doi.org/10.1016/j.urbmob.2024.100071 · checked 2026-11-16

Still **not found:** a systematic review or multi-site peer-reviewed study of permanent bike lanes on motor-vehicle delay or throughput. Journalistic analyses (Minneapolis AADT unchanged on 10 segments; Prospect Park West travel times unchanged) exist but are not peer reviewed and are not cited. The Atlanta case-control crash study and NYC DOT analysis from pass 1 remain unverified.

### 5.4 Local context (not literature, but relevant to scenarios)

Seen as search results only, not verified in detail:
- Oakland DOT, Oakland Slow Streets (oaklandca.gov/projects/oakland-slow-streets), plus an interim findings report (ABAG).
- An MTI/SJSU study, "Fewer Cars, Slower Streets: The Potential of the Oakland Slow Streets Program to Transform Communities". Summarized as finding that effects vary widely by site and that a Slow Streets designation alone does not reliably reduce through traffic or speeds.
- Telegraph Avenue Complete Streets (parking-protected bike lanes and a lane removal between 19th and 41st St, per Oakland DOT material).
- A resident-led Rockridge Slow Neighborhood pilot plan with 10 candidate projects (news item).
- College Avenue bike lanes on most of Broadway–Claremont (2021).
Treat these as scenario-design inspiration. They are not validated sources.

---

## 6. Multimodal microsimulation (cyclists, pedestrians)

**[Helbing1995]** [V] Helbing, D., Molnár, P. (1995). Social force model for pedestrian dynamics. *Physical Review E* 51, 4282–4286. DOI 10.1103/PhysRevE.51.4282. arXiv cond-mat/9805244.
Links: Social force model for pedestrian dynamics → https://doi.org/10.1103/PhysRevE.51.4282 · arXiv full text → https://arxiv.org/pdf/cond-mat/9805244 · checked 2026-11-16
Acceleration toward a desired velocity plus repulsive terms from other pedestrians and borders. The basis for pedestrian and shared-space models.

**[Anvari2015]** [V] Anvari, B., Bell, M.G.H., Sivakumar, A., Ochieng, W.Y. (2015). Modelling shared space users via rule-based social force model. *Transportation Research Part C* 51, 83–103. DOI 10.1016/j.trc.2014.10.012.
Links: Modelling shared space users via rule-based social force model → https://doi.org/10.1016/j.trc.2014.10.012 · checked 2026-11-16
Three layers: a modified social force model for mixed traffic, velocity-angle constraints for vehicles, and rules for conflicts. Calibrated on shared-space data (New Road, Brighton). Relevant to crossings, slow streets and filtered streets where cyclists and pedestrians share space with cars.

**[Twaddle2014]** [V] Twaddle, H., Schendzielorz, T., Fakler, O. (2014). Bicycles in urban areas: review of existing methods for modeling behavior. *Transportation Research Record* 2434(1), 140–146. DOI 10.3141/2434-17. Crossref confirms authors, venue, pages and DOI; its title field reads "Bicycles in Urban Areas" (the subtitle is from the pass-1 snippet). The four-family classification (longitudinally continuous, cellular automata, social force, logic) was confirmed in a pass-1 snippet.
Links: Bicycles in urban areas: review of existing methods for modeling behavior → https://doi.org/10.3141/2434-17 · checked 2026-11-16
Existing microsimulation tools produce poor bicycle trajectories and bicycle–motor interactions.

**[Grigoropoulos2019]** [V] Grigoropoulos, G., Kaths, H., Busch, F. (2019). Introducing the effect of bicyclist stabilization control in microscopic traffic simulation. *2019 IEEE Intelligent Transportation Systems Conference (ITSC)*, pp. 1373–1378. DOI 10.1109/ITSC.2019.8916880 (Crossref). Social forces translated into changes in travel direction. Car-following models usually handle bicycles with lateral-position rules.
Links: Introducing the effect of bicyclist stabilization control in microscopic traffic simulation → https://doi.org/10.1109/ITSC.2019.8916880 · checked 2026-11-16

**Cyclist microsimulation models, 2016–2025 (pass 2, partly filled):**

**[Twaddle2016]** [V] Twaddle, H., Grigoropoulos, G. (2016). Modeling the speed, acceleration, and deceleration of bicyclists for microscopic traffic simulation. *Transportation Research Record* 2587(1), 8–16. DOI 10.3141/2587-02 (Crossref). Author preprint read in full (TU Wuppertal copy, 2026-11-12). Munich intersection data: 1030 trajectories from four signalized intersections in the city center.
Links: Modeling the speed, acceleration, and deceleration of bicyclists for microscopic traffic simulation → https://doi.org/10.3141/2587-02 · checked 2026-11-16
Numbers taken: Table 2, bicyclists riding straight on a bicycle lane with a gap over 2 s and a green phase (N = 466): crossing speed mean 5.23 m/s, SD 1.25 m/s; mean minimum speed 4.20 m/s, mean maximum speed 6.02 m/s. The introduction cites earlier studies with mean speeds of 3.2 to 6.9 m/s and mean accelerations of 0.23 to 1.07 m/s². These are speeds through a junction on green, so they are probably higher than mid-block speeds with stops. The paper gives no acceleration range that maps onto the simulator's IDM `a`, `b` or `T`.

**[Kaths2023]** [V-meta] Kaths, H. (2023). A movement and interaction model for cyclists and other non-lane-based road users. *Frontiers in Future Transportation* 4, DOI 10.3389/ffutr.2023.1183270 (Crossref). Per its abstract (search record): built on the NOMAD pedestrian model and calibrated on cyclist trajectories at four signalized Munich intersections. Full text not read.
Links: A movement and interaction model for cyclists and other non-lane-based road users → https://doi.org/10.3389/ffutr.2023.1183270 · checked 2026-11-16

**[Schmidt2023]** [V-meta, thesis-grade] Schmidt, C., Dabiri, A., Schulte, F., Happee, R., Moore, J. (2023). Essential bicycle dynamics for microscopic traffic simulation: An example using the social force model. *The Evolving Scholar* (TU Delft), DOI 10.24404/63fe3f96e46cae666e6d2463 (Crossref). A review/preprint-style item. Not read.
Links: Essential bicycle dynamics for microscopic traffic simulation: An example using the social force model → https://doi.org/10.24404/63fe3f96e46cae666e6d2463 · checked 2026-11-16

**[Haque2024]** [V-meta, preprint] Haque, M., Hamdar, S., Talebpour, A. (2024). Bridging the gap between micro-economics and micro-mobility: a two-dimensional risk-based microscopic model of pedestrians' and bicyclists' operational behaviors. arXiv 2407.19172 (authors, title and date confirmed by the arXiv API). A preprint. Not known to be peer reviewed. Calibrated on trajectory data per search summary; not read.
Links: arXiv full text → https://arxiv.org/pdf/2407.19172 · checked 2026-11-16

Still **not found:** a verified 2018–2026 *review* of cyclist microsimulation. A Qu et al. 2017 e-bike social-force paper (*Advances in Mechanical Engineering*) from pass 1 stays uncited.

**Pedestrian crossing models (pass 2):**

**[Zeng2014]** [V] Zeng, W., Chen, P., Nakamura, H., Iryo-Asano, M. (2014). Application of social force model to pedestrian behavior analysis at signalized crosswalk. *Transportation Research Part C* 40, 143–159. DOI 10.1016/j.trc.2014.01.007 (Crossref). A social-force model for signalized crosswalks, including conflict with turning vehicles. Content not read beyond the title.
Links: Application of social force model to pedestrian behavior analysis at signalized crosswalk → https://doi.org/10.1016/j.trc.2014.01.007 · checked 2026-11-16

**[Tian2022]** [V-meta] Tian, K., Markkula, G., Wei, C., Lee, Y.M., Madigan, R., Merat, N., Romano, R. (2022). Explaining unsafe pedestrian road crossing behaviours using a psychophysics-based gap acceptance model. *Safety Science* 154, 105837. DOI 10.1016/j.ssci.2022.105837 (Crossref). A gap-acceptance model driven by visual looming cues with a logit choice, per its search summary. Relevant to unsignalized crossings. Not read.
Links: Explaining unsafe pedestrian road crossing behaviours using a psychophysics-based gap acceptance model → https://doi.org/10.1016/j.ssci.2022.105837 · checked 2026-11-16

**[Wang2025]** [V-meta] Wang, Y., Srinivasan, A.R., Jokinen, J.P.P., Oulasvirta, A., Markkula, G. (2025). Pedestrian crossing decisions can be explained by bounded optimal decision-making under noisy visual perception. *Transportation Research Part C* 171, 104963. DOI 10.1016/j.trc.2024.104963 (Crossref; initials beyond the first were taken from the search record). Reinforcement-learning model of speed-dependent gap acceptance. Not read.
Links: Pedestrian crossing decisions can be explained by bounded optimal decision-making under noisy visual perception → https://doi.org/10.1016/j.trc.2024.104963 · checked 2026-11-16

Still **not found:** a verified calibrated microsimulation rule set for pedestrians crossing *unsignalized neighborhood* streets with yielding drivers. A FHWA-style 27-mid-block-crossing gap-acceptance prototype and a WCTR 2010 discrete-choice model were seen only as search snippets and are not cited.

**Pedestrian and cyclist parameter sources (multimodal-agents, pass 3, 2026-11-12).** Network access reached Crossref, PubMed, the NACTO-hosted copy of TCRP 112 / NCHRP 562, the FHWA site and several agency report PDFs. The California statute pages (leginfo, Justia, FindLaw) answered 403.

**[Fitzpatrick2006]** [V] Fitzpatrick, K., Turner, S., Brewer, M., Carlson, P., Ullman, B., Trout, N., Park, E.S., Whitacre, J., Lalani, N., Lord, D. (2006). *Improving Pedestrian Safety at Unsignalized Crossings.* TCRP Report 112 / NCHRP Report 562. Transportation Research Board, Washington, DC. DOI 10.17226/13962 (Crossref; Crossref lists no authors, the author list is from the report's title page). Full text read from the PDF. Page numbers are the printed ones.
Links: Improving Pedestrian Safety at Unsignalized Crossings → https://doi.org/10.17226/13962 · checked 2026-11-16
Numbers taken:
- Table 18 (p. 45): walking speed of 2430 walking pedestrians in the field studies, 15th percentile 3.70 ft/s (1.13 m/s), 50th percentile 4.72 ft/s (1.44 m/s). Young (2324) 1.15 and 1.45 m/s; older (106) 0.92 and 1.30 m/s. The report's recommendation is 3.5 ft/s (1.1 m/s) for design, 3.0 ft/s (0.9 m/s) where older pedestrians matter (Table 20 discussion, p. 47).
- Table 11 (p. 25): pedestrian critical gap from HCM Equation 18-17 with 12-ft lanes, 4 ft/s walking speed and a 3-s start-up time: 9.0 s for two through lanes, 15.0 s for four. That is crossing distance / walking speed + 3 s.
- Tables 21 and 22 (p. 48): motorist yielding to staged pedestrians. High-visibility signs and markings: one site at a 25 mph limit 61%, two sites at 35 mph 10% and 24% (average 17%). In-street crossing signs at 25 to 30 mph limits: 82 to 91%, average 87%, all on two-lane streets. Median refuge islands (marked crosswalks, 6 sites): 7 to 75%, average 34%. The report states that number of lanes and posted speed limit were statistically significant for yielding.
These are mostly sites with a treatment, so they are not the baseline for a plain marked crosswalk.

**[Bertulis2014]** [V-meta] Bertulis, T., Dulaski, D.M. (2014). Driver approach speed and its impact on driver yielding to pedestrian behavior at unsignalized crosswalks. *Transportation Research Record* 2464(1), 46–51. DOI 10.3141/2464-06 (Crossref). Abstract read from the Crossref record; the full text was not read.
Links: Driver approach speed and its impact on driver yielding to pedestrian behavior at unsignalized crosswalks → https://doi.org/10.3141/2464-06 · checked 2026-11-16
Staged pedestrian at marked crosswalks, nine sites in the Boston area, 100 trials per site. Yielding fell as the 85th percentile speed rose. On the eight two-lane streets it ran from 75% at the 20 mph street to 17% at the 37 mph street. The one four-lane street had 9%.

**[OBrien2022]** [V] O'Brien, S.W., Ahmed, I., Chase, T., Searcy, S., Kearns, B., Pyo, K., Zegeer, C.V. (2022). *Yielding Compliance at High Visibility Crosswalks.* Report FHWA/NC/2019-18, Highway Safety Research Center, University of North Carolina, for the North Carolina Department of Transportation. May 2022. `https://rosap.ntl.bts.gov/view/dot/64540` (PDF read in full; no DOI).
Links: Yielding Compliance at High Visibility Crosswalks → https://rosap.ntl.bts.gov/view/dot/64540 · checked 2026-11-16
Staged-pedestrian yielding at 65 crossings in Cary, Clayton and Raleigh before any conversion. Tables 4-1, 4-2 and 4-3 give, per site, the control type, posted speed, lanes, marking style (U unmarked, T transverse, C continental), number of staged events and number of yields. Pooling the uncontrolled sites in those tables (our arithmetic, sites with the pedestrian-signage flag included):
- 25 mph, all two-lane: unmarked 38 yields in 475 events (8.0%, 11 sites); marked with transverse or continental lines 189 in 579 (32.6%, 9 sites).
- All speeds (25 and 35 mph): unmarked 70 in 644 (10.9%, 14 sites); marked 252 in 675 (37.3%, 12 sites).
The three marked 35 mph sites pooled to 65.6% (63 in 96) and are single-site outliers. The study is from North Carolina cities, not California.

**[Brewer2006]** [V-meta] Brewer, M.A., Fitzpatrick, K., Whitacre, J.A., Lord, D. (2006). Exploration of pedestrian gap-acceptance behavior at selected locations. *Transportation Research Record* 1982(1), 132–140. DOI 10.1177/0361198106198200117 (Crossref). Abstract read from Crossref.
Links: Exploration of pedestrian gap-acceptance behavior at selected locations → https://doi.org/10.1177/0361198106198200117 · checked 2026-11-16
Data from 42 sites in seven states. At the 11 approaches with enough events, 85th percentile accepted gaps were 5.3 to 9.4 s and grew with crossing distance. All were below the MUTCD critical gap for a 3.5 ft/s walking speed. Pedestrians often used "rolling gaps", starting before the far lane was clear.

**[Beck2019]** [V-meta] Beck, B., Chong, D., Olivier, J., Perkins, M., Tsay, A., Rushford, A., Li, L., Cameron, P., Fry, R., Johnson, M. (2019). How much space do drivers provide when passing cyclists? Understanding the impact of motor vehicle and infrastructure characteristics on passing distance. *Accident Analysis & Prevention* 128, 253–260. DOI 10.1016/j.aap.2019.03.007 (Crossref). Abstract read via PubMed (PMID 30981377).
Links: How much space do drivers provide when passing cyclists? Understanding the impact of motor vehicle and infrastructure characteristics on passing distance → https://doi.org/10.1016/j.aap.2019.03.007 · checked 2026-11-16
Victoria, Australia, 18,527 passes recorded by 60 cyclists. Passing distance is the lateral gap from handlebar end to vehicle. Median 173 cm (Q1 137, Q3 224); 5.9% of passes under 100 cm. Buses passed 28 cm closer than sedans; a marked bike lane with parked cars lowered the mean by 40 cm.

**[Hamm2026]** [V-meta] Hamm, L., Miller, M. (2026). Bicyclist overtaking in naturalistic riding data: speed, clearance, and implications for injury risk. *Traffic Injury Prevention* 27(sup1), S232–S241. DOI 10.1080/15389588.2026.2686799 (Crossref). Abstract read via PubMed (PMID 42406922).
Links: Bicyclist overtaking in naturalistic riding data: speed, clearance, and implications for injury risk → https://doi.org/10.1080/15389588.2026.2686799 · checked 2026-11-16
Six commuter cyclists, 8,753 passes with vehicle speed. Mean passing speed from about 10 m/s on residential roads to nearly 15 m/s on primary and four-lane roads. Mean lateral clearance 2.2 to 3.0 m in most contexts, rising only 0.016 m per 1 m/s of passing speed. Painted bike lanes went with 0.31 m less clearance and 1.36 m/s higher passing speed than roads without bicycle accommodation.

**[Rasch2020]** [V-partial] Rasch, A., Åkerberg Boda, C., Thalya, P., Aderum, T., Knauss, A., Dozza, M. (2020). How do oncoming traffic and cyclist lane position influence cyclist overtaking by drivers? *Accident Analysis & Prevention* 142, 105569. DOI 10.1016/j.aap.2020.105569 (Crossref). Open full text (Chalmers repository) skimmed for the design; results not extracted.
Links: How do oncoming traffic and cyclist lane position influence cyclist overtaking by drivers? *Accident Analysis & Prevention* 142, 105569 → https://doi.org/10.1016/j.aap.2020.105569 · checked 2026-11-16
Test-track overtaking of a robot cyclist, with an oncoming vehicle set to arrive at 6 s or 9 s time-to-collision (measured when the participant's car was 2 s from the cyclist), or absent. Drivers kept smaller margins at the shorter gap and when the cyclist rode nearer the lane center. It reports no minimum acceptable gap.

**[CVC21760]** [V-partial] California Vehicle Code section 21760 ("Three Feet for Safety Act", added by AB 1371 in 2013, amended by AB 1909 in 2022). A driver overtaking a bicycle going the same way shall not pass with less than three feet between any part of the vehicle and any part of the bicycle or its operator. The statute text above comes from search-result summaries of the code; the official pages (leginfo, Justia, FindLaw) returned 403 and were not opened. Three feet is 0.9144 m.

**[CVC275]** [V-partial] California Vehicle Code section 275 (definition of "crosswalk"). A crosswalk is either the portion of a roadway within the prolongation or connection of the boundary lines of sidewalks at intersections where the intersecting roadways meet at approximately right angles (except the prolongation of such lines from an alley), or any portion of a roadway distinctly indicated for pedestrian crossing by lines or other markings on the surface. Read 2026-11-13 in search-result excerpts of the 2011 code text and of the California MUTCD 2026, part 3C, which refers to the section; the official page (leginfo.legislature.ca.gov) and Justia could not be opened from this session, so the current wording was not confirmed. Used for one rule: a network node with two legs is a point along one street, so it has no unmarked crosswalk.

Not found despite searching: a published rule for how many seconds of oncoming gap a driver needs before passing a cyclist on an urban two-lane street (only [Rasch2020] test-track conditions); a threshold speed difference for a "close pass"; a PET threshold validated for vehicle-pedestrian or vehicle-bicycle encounters; and a source for the 3.3 m urban lane width (the guides found state ranges of 10 to 12 ft in secondary summaries only).

---

## 7. Reference simulators and safety surrogate measures

### 7.1 Simulators

**[Lopez2018]** [V] Alvarez Lopez, P., Behrisch, M., Bieker-Walz, L., Erdmann, J., Flötteröd, Y.-P., Hilbrich, R., Lücken, L., Rummel, J., Wagner, P., Wießner, E. (2018). Microscopic traffic simulation using SUMO. *Proc. 21st IEEE ITSC*, Maui, pp. 2575–2582. DOI 10.1109/ITSC.2018.8569938.
Links: Microscopic traffic simulation using SUMO → https://doi.org/10.1109/ITSC.2018.8569938 · checked 2026-11-16
The SUMO reference. It defaults to Krauß and has IDM, intermodal and pedestrian models. The documentation site is sumo.dlr.de.

**[Horni2016]** [V] Horni, A., Nagel, K., Axhausen, K.W. (eds.) (2016). *The Multi-Agent Transport Simulation MATSim.* Ubiquity Press, London. DOI 10.5334/baw. Open access (CC BY 4.0).
Links: The Multi-Agent Transport Simulation MATSim → https://doi.org/10.5334/baw · checked 2026-11-16
Co-evolutionary agent-based, queue-based mobility. A reference for plan-based demand and iterative route and time-of-day replanning.

**[Zhang2019CF]** [V] Zhang, H., Feng, S., Liu, C., Ding, Y., Zhu, Y., Zhou, Z., Zhang, W., Yu, Y., Jin, H., Li, Z. (2019). CityFlow: A multi-agent reinforcement learning environment for large scale city traffic scenario. *Proc. WWW '19 (demo)*, San Francisco, pp. 3620–3624. DOI 10.1145/3308558.3314139 (Crossref). arXiv 1905.05217.
Links: CityFlow: A multi-agent reinforcement learning environment for large scale city traffic scenario → https://doi.org/10.1145/3308558.3314139 · arXiv full text → https://arxiv.org/pdf/1905.05217 · checked 2026-11-16
Claimed to be more than twenty times faster than SUMO. A useful design reference for a lightweight engine with a data-oriented layout.

**A/B Street** [V-partial] Carlino, D. et al. A/B Street. Open-source (Apache-2.0, Rust), runs in the browser, built on OpenStreetMap and census data. Has an A/B test mode with two simulations side by side. `https://abstreet.org`, repository `a-b-street/abstreet`. **No peer-reviewed paper was found.** Cited as software only. Its own docs describe it as a simplified game-like model for advocacy, so it is the closest analog to this project's UX.

### 7.2 Safety surrogate measures

**[Hayward1972]** [V-partial] Hayward, J.C. (1972). Near miss determination through use of a scale of danger. *Highway Research Record* 384, 24–34. Introduced time-to-collision (TTC), after his 1971 Penn State thesis. The classic TTC assumes constant speeds, a known limitation.

**TTC and PET definitions** (the PET definition is **checked against** [FHWA-SSAM2008] Chapter 2; the TTC formula is **unchecked - from memory**; these are the standard definitions, and the descriptions of PET as "time between the first road user leaving and the second arriving at the conflict point" and of TTC/PET as the most widely used proximal indicators were consistent across pass-2 search summaries):

```
TTC = s / (v_follower - v_leader)   if v_follower > v_leader, else ∞
PET = t_second_user_arrives - t_first_user_left   (conflict-point crossing times)
```

**[Allen1978]** [V-partial] Allen, B.L., Shin, B.T., Cooper, P.J. (1978). Analysis of traffic conflicts and collisions. *Transportation Research Record* 667, 67–74. Pass 2: the SWOV review R-83-9 lists it as "Allen, Shin & Cooper, McMaster University, 1977; TRR 667, pp. 67-74, 1978", which confirms the citation. No source opened confirmed that this paper defines PET, so "the usual PET citation" remains secondary. The Cooper "Experience with traffic conflicts in Canada" TRID record (TRID 211381) confirms the PET origin in Canadian work.

**[Mahmud2017]** [V] Mahmud, S.M.S., Ferreira, L., Hoque, M.S., Tavassoli, A. (2017). Application of proximal surrogate indicators for safety evaluation: A review of recent developments and research needs. *IATSS Research* 41(4), 153–163. DOI 10.1016/j.iatssr.2017.02.001. Open access.
Links: Application of proximal surrogate indicators for safety evaluation: A review of recent developments and research needs → https://doi.org/10.1016/j.iatssr.2017.02.001 · checked 2026-11-16
Reviews TTC, PET and related indicators, and their strengths and limitations.
**Threshold values:** a TTC threshold of 1.5 s is the SSAM default ([FHWA-SSAM2008], checked, vehicle-to-vehicle). No PET threshold for vehicle-pedestrian or vehicle-bicycle encounters was found in a source that could be read. Use both only as adjustable parameters.

**[FHWA-SSAM2008]** [V] Federal Highway Administration (2008). *Surrogate Safety Assessment Model and Validation: Final Report.* FHWA-HRT-08-051, June 2008. Chapter 2 read at `https://www.fhwa.dot.gov/publications/research/safety/08051/02.cfm` (no DOI found).
Links: Surrogate Safety Assessment Model and Validation: Final Report → https://www.fhwa.dot.gov/publications/research/safety/08051/02.cfm#:~:text=SSAM%20utilizes%20a%20default%20TTC%20value%20of%201.5%20seconds · PET definition → https://www.fhwa.dot.gov/publications/research/safety/08051/02.cfm#:~:text=the%20post%2Dencroachment%20time%20%28PET%29 · checked 2026-11-16
States that SSAM defaults to a TTC threshold of 1.5 s "as suggested in previous research", and defines PET as the time between the first vehicle last occupying a position and the second arriving at it, with zero meaning a collision. The chapter does not give a PET threshold; it attributes the use of one to Hydén. These cover vehicle-to-vehicle interactions only.

### 7.3 Map data conventions (OpenStreetMap)

**[OSMRestriction]** [V-meta] OpenStreetMap Wiki, "Relation:restriction". `https://wiki.openstreetmap.org/wiki/Relation:restriction` (wikitext fetched 2026-11-12, HTTP 200). Defines the restriction relation with a `from` way, a `via` node or way and a `to` way. The `restriction` values read there are `no_left_turn`, `no_right_turn`, `no_straight_on`, `no_u_turn` and the `only_*` forms. It also documents `restriction:conditional` for restrictions that hold only at certain times, with several values separated by semicolons. Used by the importer to ban motor-vehicle movements. Community documentation, not a standard.
Links: Relation:restriction → https://wiki.openstreetmap.org/wiki/Relation:restriction#:~:text=restriction%20that%20only%20exists%20under%20certain%20conditions%2C%20such%20as%20time · checked 2026-11-16

**[OSMTurnLanes]** [V-meta] OpenStreetMap Wiki, "Key:turn" (section "Indicated turns by lane"; `Key:turn:lanes` redirects there). `https://wiki.openstreetmap.org/wiki/Key:turn` (wikitext fetched 2026-11-12, HTTP 200). Describes `turn:lanes` as the indicated turn of each lane, with the `:forward` and `:backward` suffixes for a specific direction of a way. The page states that lane tagging does not replace turn restrictions. Its examples separate lanes with `|`, for example `turn:lanes:forward=left|through;right`. The importer only counts lanes marked left-turn only, so the order of lanes does not matter to it.
Links: Key:turn → https://wiki.openstreetmap.org/wiki/Key:turn#Indicated_turns_by_lane · checked 2026-11-16

**[OSMService]** [V-meta] OpenStreetMap Wiki, "Key:service" and "Tag:service=drive-through". `https://wiki.openstreetmap.org/wiki/Key:service` and `https://wiki.openstreetmap.org/wiki/Tag:service%3Ddrive-through` (HTML fetched 2026-11-13, HTTP 200). The key page lists the values of `service` on `highway=service` ways: `parking_aisle`, `driveway`, `alley`, `emergency_access`, `drive-through`, `slipway`. The tag page describes `service=drive-through` as "a drive-through way where customers can visit a business without leaving their" vehicle. The importer leaves out `parking_aisle`, `driveway` and `drive-through` ways: they serve one property and are not through routes.
Links: Key:service → https://wiki.openstreetmap.org/wiki/Key:service#:~:text=parking_aisle · Tag:service=drive-through → https://wiki.openstreetmap.org/wiki/Tag:service%3Ddrive-through#:~:text=a%20drive%2Dthrough%20way%20where%20customers%20can%20visit%20a%20business · checked 2026-11-16

**[OSMStop]** [V-meta] OpenStreetMap Wiki, "Tag:highway=stop". `https://wiki.openstreetmap.org/wiki/Tag:highway%3Dstop` (wikitext fetched 2026-11-16, HTTP 200). Minor-road stops are mapped as `highway=stop` nodes on the approaches that must stop, at the stopping point, optionally with `stop=minor`, and the page says not to tag the junction node with `highway=stop` because not all approaches stop. A simple all-way stop may be mapped on the junction node with `highway=stop` and `stop=all`. Direction is given with `direction=forward|backward`. A junction-node stop without `stop=all` therefore does not say which approaches stop; the importer reads it as an all-way stop. Community documentation, not a standard.
Links: Tag:highway=stop → https://wiki.openstreetmap.org/wiki/Tag:highway%3Dstop#All-way_stop · checked 2026-11-16

### 7.4 Sources for the simulator audit (pass 4, 2026-11-12)

Added for `docs/simulator-audit.md`. All pages and PDFs below were fetched on 2026-11-12 and the parts the audit uses were read; the tag says what was read. Software licenses are stated only where the project's own page states them. These are documentation and guidance, not peer-reviewed results, unless the entry says otherwise. No source code was opened.

**[SUMO-Docs]** [V] Eclipse SUMO documentation, `https://sumo.dlr.de/docs/`. Pages read in full or in the relevant sections: Tools/Turns (route sampling from counts), Simulation/Calibrator, Demand/Dynamic_User_Assignment, Demand/Automatic_Routing, Simulation/Intersections, Simulation/Traffic_Lights, Simulation/Pedestrians, Simulation/Bicycles, Simulation/SublaneModel, Simulation/Meso, Simulation/Output/SSM_Device, Simulation/SaveAndLoad, Networks/Import/OpenStreetMap. The project home page (`https://eclipse.dev/sumo/`) states that SUMO is available under the Eclipse Public License 2.0 and the GNU General Public License 2.0. The reference paper is [Lopez2018].
Links: Eclipse SUMO documentation → https://sumo.dlr.de/docs/ · Turns tool → https://sumo.dlr.de/docs/Tools/Turns.html · Calibrator → https://sumo.dlr.de/docs/Simulation/Calibrator.html · Dynamic user assignment → https://sumo.dlr.de/docs/Demand/Dynamic_User_Assignment.html · Automatic routing → https://sumo.dlr.de/docs/Demand/Automatic_Routing.html · Intersections → https://sumo.dlr.de/docs/Simulation/Intersections.html · Traffic lights → https://sumo.dlr.de/docs/Simulation/Traffic_Lights.html · Pedestrians → https://sumo.dlr.de/docs/Simulation/Pedestrians.html · Bicycles → https://sumo.dlr.de/docs/Simulation/Bicycles.html · Sublane model → https://sumo.dlr.de/docs/Simulation/SublaneModel.html · Mesoscopic model → https://sumo.dlr.de/docs/Simulation/Meso.html · SSM device → https://sumo.dlr.de/docs/Simulation/Output/SSM_Device.html · Save and load → https://sumo.dlr.de/docs/Simulation/SaveAndLoad.html · OpenStreetMap import → https://sumo.dlr.de/docs/Networks/Import/OpenStreetMap.html · checked 2026-11-16

**[MATSim-Guide]** [V] *The Multi-Agent Transport Simulation MATSim*, "Extract of selected chapters to serve as user guide", compiled 2026-08-25, `https://matsim.org/files/book/partOne-latest.pdf` (linked from `https://www.matsim.org/the-book`). Read: chapter 1 (traffic flow model and co-evolutionary algorithm), chapter 4 (replanning strategies, QSim traffic dynamics, sample-size factors) and section 11.4 (counts). The book is released under CC BY 4.0 per the site; the software license is not stated on the pages read. The full book is [Horni2016]. The Cadyts chapter is not in the extract.
Links: The Multi-Agent Transport Simulation MATSim → https://matsim.org/files/book/partOne-latest.pdf#page=12 · replanning strategies, PDF p. 45 → https://matsim.org/files/book/partOne-latest.pdf#page=45 · counts, section 11.4, PDF p. 86 → https://matsim.org/files/book/partOne-latest.pdf#page=86 · checked 2026-11-16

**[Flotterod2011]** [V-meta] Flötteröd, G., Bierlaire, M., Nagel, K. (2011). Bayesian demand calibration for dynamic traffic simulations. *Transportation Science* 45(4), 541-561. DOI 10.1287/trsc.1100.0367 (Crossref). Not opened. Cited only for the existence of a count-based calibration scheme that the MATSim guide lists as "Cadyts integration"; its method is not described in the audit.
Links: Bayesian demand calibration for dynamic traffic simulations → https://doi.org/10.1287/trsc.1100.0367 · checked 2026-11-16

**[Zhou2014DTALite]** [V-meta] Zhou, X., Taylor, J. (2014). DTALite: A queue-based mesoscopic traffic simulator for fast model evaluation and calibration. *Cogent Engineering* 1(1), 961345. DOI 10.1080/23311916.2014.961345 (Crossref). The PDF host returned HTTP 403, so the paper was not read. What the audit says about DTALite comes from [NDOT-DTA2017].
Links: DTALite: A queue-based mesoscopic traffic simulator for fast model evaluation and calibration → https://doi.org/10.1080/23311916.2014.961345 · checked 2026-11-16

**[NDOT-DTA2017]** [V] Nevada Department of Transportation (2017). *Development and Calibration of Regional Dynamic Traffic Assignment Models for the Estimation of Traffic Performance Measures in Nevada.* NDOT Research Report 557-14-803, February 2017. `https://rosap.ntl.bts.gov/view/dot/35062/dot_35062_DS1.pdf`. Read: the software overview, the intersection-modeling limitation and the origin-destination matrix estimation method of DTALite (section 4.8.1). DynusT is described there only in one paragraph.
Links: Development and Calibration of Regional Dynamic Traffic Assignment Models for the Estimation of Traffic Performance Measures in Nevada → https://rosap.ntl.bts.gov/view/dot/35062/dot_35062_DS1.pdf#page=67 · intersection modeling, PDF p. 37 → https://rosap.ntl.bts.gov/view/dot/35062/dot_35062_DS1.pdf#page=37 · checked 2026-11-16

**[FHWA-TAT3-2019]** [V] Federal Highway Administration (2019). *Traffic Analysis Toolbox Volume III: Guidelines for Applying Traffic Microsimulation Modeling Software, 2019 Update to the 2004 Version.* FHWA-HOP-18-036, April 2019. `https://ops.fhwa.dot.gov/publications/fhwahop18036/fhwahop18036.pdf`. Chapter 5 (calibration criteria I to IV, representative days, variation envelopes) read in full. The 2004 version with its per-measure targets was not read; the 2004 targets in the audit come from a state manual and are marked secondary.
Links: Traffic Analysis Toolbox Volume III: Guidelines for Applying Traffic Microsimulation Modeling Software, 2019 Update to the 2004 Version → https://ops.fhwa.dot.gov/publications/fhwahop18036/fhwahop18036.pdf#page=79 · checked 2026-11-16

**[TxDOT-TSP13]** [V-partial] Texas Department of Transportation, *Traffic Simulation Manual*, chapter 13 "Microsimulation Analysis", sections 13.5.2 and 13.5.2.4, `https://www.txdot.gov/manuals/des/tsp/chapter-13-microsimulation-analysis/13-5-calibration/13-5-2-acceptability-criteria.html`. Read for the GEH guideline table and for its summary of the FHWA criteria. One state's adaptation, secondary to [FHWA-TAT3-2019].
Links: Traffic Simulation Manual → https://www.txdot.gov/manuals/des/tsp/chapter-13-microsimulation-analysis/13-5-calibration/13-5-2-acceptability-criteria.html#:~:text=this%20guidance%20uses%20the%20Geoffrey%20E.%20Havers%20%28GEH%29%20formula · checked 2026-11-16

**[WebTAG-M3.1]** [V] UK Department for Transport. *TAG Unit M3.1 Highway Assignment Modelling*, May 2026 version read, `https://assets.publishing.service.gov.uk/media/664dad464f29e1d07fadcc39/tag-m3-1-highway-assignment-modelling.pdf`. Read: sections 3.3 (flow and journey-time validation criteria), 3.4 (convergence), 4.2 (counts), 9.3, appendix C (microsimulation: calibration, validation, number of runs, warm-up). The GEH formula is an image in this PDF; its form is taken from [TfL-TMG4]. Re-read 2026-11-15 for the run-count guidance: C.3.13 (multiple runs are needed for statistically significant output; the number depends on scheme type, area, volume, re-routeing and congestion), C.3.14 (analyze the variability of statistics across seeds, report confidence intervals, and demonstrate that enough runs were made for the interventions assessed to be meaningfully differentiated), C.9.1 (use the average over a number of runs; a minimum of 10 is "a starting point", explicitly not an endorsement of a number; no cherry-picking of seeds), C.10.1 (document the number of runs and the seeds). It does not prescribe an interval formula, a confidence level, paired differences between options or a stopping rule.
Links: TAG Unit M3.1 Highway Assignment Modelling → https://assets.publishing.service.gov.uk/media/664dad464f29e1d07fadcc39/tag-m3-1-highway-assignment-modelling.pdf#page=31 · 3.3.10 to 3.3.12, flow validation, PDF p. 31 → https://assets.publishing.service.gov.uk/media/664dad464f29e1d07fadcc39/tag-m3-1-highway-assignment-modelling.pdf#page=31 · 3.4, convergence, PDF p. 33 → https://assets.publishing.service.gov.uk/media/664dad464f29e1d07fadcc39/tag-m3-1-highway-assignment-modelling.pdf#page=33 · C.3.13 to C.3.14, number of runs, PDF p. 77 → https://assets.publishing.service.gov.uk/media/664dad464f29e1d07fadcc39/tag-m3-1-highway-assignment-modelling.pdf#page=77 · C.9.1 and C.10.1, PDF p. 84 → https://assets.publishing.service.gov.uk/media/664dad464f29e1d07fadcc39/tag-m3-1-highway-assignment-modelling.pdf#page=84 · checked 2026-11-16

**[TfL-TMG4]** [V] Transport for London (2021). *Traffic Modelling Guidelines, Version 4.0*, September 2021. `https://content.tfl.gov.uk/traffic-modelling-guidelines.pdf`. Read: the Vissim validation requirements (section 7.5), appendix II (GEH, formula and worked table), appendix IV (dynamic assignment convergence methods), the cyclist validation section and the guidance on retaining rat runs in assignment networks. Re-read 2026-11-15 for 7.5.1 "Randomness": a single seed is one potential outcome and can bias the result; calibrate and validate on at least 20 seeds; more runs for saturated models; the number needed can be calculated if the required confidence level is known; seeds form a continuous range with a fixed increment, all are listed in the report, and the same seeds are carried over to the proposed runs. It does not give the interval formula or say how to compare two proposed options.
Links: Traffic Modelling Guidelines, Version 4.0 → https://content.tfl.gov.uk/traffic-modelling-guidelines.pdf#page=427 · 7.5.1 Randomness, PDF p. 427 → https://content.tfl.gov.uk/traffic-modelling-guidelines.pdf#page=427 · Appendix II, GEH, PDF p. 578 → https://content.tfl.gov.uk/traffic-modelling-guidelines.pdf#page=578 · checked 2026-11-16

**[Ernst2004]** [V-meta] Ernst, M.D. (2004). Permutation methods: a basis for exact inference. *Statistical Science* 19(4), 676–685. DOI 10.1214/088342304000000396 (Crossref). Cited for the label-shuffling test that the keep rule tried first and dropped.
Links: Permutation methods: a basis for exact inference → https://doi.org/10.1214/088342304000000396 · checked 2026-12-24

**[EfronTibshirani1993]** [V-meta] Efron, B., Tibshirani, R.J. (1993). *An Introduction to the Bootstrap.* Chapman & Hall/CRC. DOI 10.1201/9780429246593 (Crossref, dated 1994 there). Chapter 16, "Hypothesis testing with the bootstrap", pp. 220–236, DOI 10.1007/978-1-4899-4541-9_16 (Crossref). Cited for the keep rule's test: two samples are moved to a common mean and resampled to get the distribution under no difference.
Links: Hypothesis testing with the bootstrap → https://doi.org/10.1007/978-1-4899-4541-9_16 · checked 2026-12-24

**[PhipsonSmyth2010]** [V-meta] Phipson, B., Smyth, G.K. (2010). Permutation p-values should never be zero: calculating exact p-values when permutations are randomly drawn. *Statistical Applications in Genetics and Molecular Biology* 9(1). DOI 10.2202/1544-6115.1585 (Crossref). The abstract says that p-values from Monte Carlo draws are understated by about one over the number of draws, in general and for permutations. Cited for the keep rule's p-value, (count + 1) / (draws + 1).
Links: Permutation p-values should never be zero → https://doi.org/10.2202/1544-6115.1585 · checked 2026-12-24

**[NIST-Handbook]** [V] NIST/SEMATECH e-Handbook of Statistical Methods, `https://www.itl.nist.gov/div898/handbook/`. Pages fetched 2026-11-15: 7.2.2.1 "Confidence interval approach" (two-sided interval for a mean with unknown standard deviation, the sample mean plus or minus the t critical value times s over the square root of N, N - 1 degrees of freedom), 1.3.5.3 "Two-Sample t-Test for Equal Means" (for paired samples the difference of each pair is calculated and the one-sample formulas apply) and 1.3.6.7.2 "Critical Values of the Student's t Distribution" (the table behind `paired::T975`: the 0.975 column for 1 to 60 degrees of freedom). Section 7.3 states that the tests there assume normally distributed data. The Handbook is a general statistics reference, not traffic guidance. Applying it to per-seed differences of simulation output assumes those differences are close to normal: ASSUMPTION, not checked for these outputs.
Links: NIST/SEMATECH e-Handbook of Statistical Methods → https://www.itl.nist.gov/div898/handbook/ · 7.2.2.1 Confidence interval approach → https://www.itl.nist.gov/div898/handbook/prc/section2/prc221.htm · 1.3.5.3 Two-Sample t-Test for Equal Means → https://www.itl.nist.gov/div898/handbook/eda/section3/eda353.htm · 1.3.6.7.2 Critical Values of the Student's t Distribution → https://www.itl.nist.gov/div898/handbook/eda/section3/eda3672.htm · checked 2026-11-16

**[Aimsun-Manual]** [V] Aimsun Next User Manual, `https://docs.aimsun.com/next/latest/UsersManual/`. Pages read: Dynamic Traffic Assignment (26.0.0), Stochastic Route Choice (latest), Dynamic User Equilibrium (22.0.4), Calibration and Validation of Aimsun Models (latest). Aimsun is commercial software; the pages state no license terms.
Links: Aimsun Next User Manual → https://docs.aimsun.com/next/latest/UsersManual/ · Dynamic Traffic Assignment → https://docs.aimsun.com/next/26.0.0/UsersManual/DynamicTrafficAssignment.html · Stochastic Route Choice → https://docs.aimsun.com/next/latest/UsersManual/StochasticRouteChoice.html · Dynamic User Equilibrium → https://docs.aimsun.com/next/22.0.4/UsersManual/DynamicUserEquilibrium.html · Calibration and Validation → https://docs.aimsun.com/next/latest/UsersManual/CalibrationAndValidationOfAimsunModels.html · checked 2026-11-16

**[ABStreet-Docs]** [V] A/B Street project documentation, `https://a-b-street.github.io/docs/` (read through the single-page version `print.html`): user guide, LTN tool description and technical details, traffic signal model, importing a city, scenario data format, project case studies and development notes (the section on gridlock). See also [ABStreet-LTN-Talk]. License as in the A/B Street entry in section 7.1.
Links: A/B Street project documentation → https://a-b-street.github.io/docs/ · single-page version → https://a-b-street.github.io/docs/print.html · LTN user guide → https://a-b-street.github.io/ltn/user_guide.html · traffic simulation → https://a-b-street.github.io/docs/tech/trafficsim/index.html · checked 2026-11-16

**[ABStreet-LTN-Talk]** [V] Carlino, D. (n.d.). A digital twin to design, analyse, and visualise low-traffic neighbourhoods. Conference talk slides (AI:UK), `https://dabreegster.github.io/talks/aiuk_ltn/slides.html`. The slides carry no date. Slides only: the content is outline-level.
Links: A digital twin to design, analyse, and visualise low-traffic neighbourhoods → https://dabreegster.github.io/talks/aiuk_ltn/slides.html · checked 2026-11-16

**[WWC-LTN-Guide]** [V] Walk Wheel Cycle Trust. *An introductory guide to low traffic neighbourhood design*, sections 5.1 "Design tools" and 5.2 "Filter locations". `https://www.walkwheelcycletrust.org.uk/our-services/infrastructure/an-introductory-guide-to-low-traffic-neighbourhood-design/an-introductory-guide-to-low-traffic-neighbourhood-design-contents/52-filter-locations/`. Design guidance from a UK walking and cycling charity, not research. Earlier editions were published under the name Sustrans.
Links: An introductory guide to low traffic neighbourhood design → https://www.walkwheelcycletrust.org.uk/our-services/infrastructure-design-guidance/an-introductory-guide-to-low-traffic-neighbourhood-design/an-introductory-guide-to-low-traffic-neighbourhood-design-contents/52-filter-locations/ · checked 2026-11-16

**[CityFlow-Docs]** [V] CityFlow project page and documentation, `https://cityflow-project.github.io/` and `https://cityflow.readthedocs.io/en/latest/`; the paper is [Zhang2019CF] (arXiv 1905.05217, text read). The project page states the Apache 2.0 license.
Links: CityFlow project page and documentation → https://cityflow.readthedocs.io/en/latest/introduction.html · project page → https://cityflow-project.github.io/ · paper, arXiv 1905.05217 → https://arxiv.org/pdf/1905.05217 · checked 2026-11-16

**[Verbas2024]** [V] Verbas, O., Cokyasar, T., Veiga de Camargo, P., Gurumurthy, K.M., Zuniga-Garcia, N., Auld, J. (2024). Modeling transit in a fully integrated agent-based framework: Methodology and large-scale application. arXiv 2408.05176 (eess.SY). Preprint; abstract and reference list read. Used only to confirm what POLARIS is and that it uses a mesoscopic traffic flow model described elsewhere.
Links: arXiv full text → https://arxiv.org/pdf/2408.05176 · checked 2026-11-16

**[FHWA-HRT13054]** [V] Federal Highway Administration (2013). *A Primer for Agent-Based Simulation and Modeling in Transportation Applications.* FHWA-HRT-13-054, November 2013, chapter 4 "Agent-Based Transportation Modeling Platforms". `https://www.fhwa.dot.gov/publications/research/ear/13054/005.cfm`. Read for the descriptions of TRANSIMS, MATSim and the feedback loops between route choice and simulation.
Links: A Primer for Agent-Based Simulation and Modeling in Transportation Applications → https://www.fhwa.dot.gov/publications/research/ear/13054/005.cfm#:~:text=an%20agent%2Dbased%20system%20usually%20adopts%20heuristic%20rules%20in%20feedbacks · checked 2026-11-16

**[FHWA-HRT11064]** [V-partial] Federal Highway Administration (2011). *Guide on the Consistent Application of Traffic Analysis Tools and Methods.* FHWA-HRT-11-064, chapter 7 (communication of results). `https://www.fhwa.dot.gov/publications/research/operations/11064/007.cfm`. Archived publication. The chapter title was not captured.
Links: Guide on the Consistent Application of Traffic Analysis Tools and Methods → https://www.fhwa.dot.gov/publications/research/operations/11064/007.cfm · checked 2026-11-16

**[GMNS-Spec]** [V] General Modeling Network Specification (GMNS), specification site, `https://zephyr-data-specs.github.io/GMNS/`. Table list read; field-level detail not read.
Links: General Modeling Network Specification (GMNS) → https://zephyr-data-specs.github.io/GMNS/ · checked 2026-11-16

**[CARLA-TM]** [V] CARLA Simulator documentation, "Traffic Manager", `https://carla.readthedocs.io/en/latest/adv_traffic_manager/`. Read for the architecture and the stated limits of junction priority.
Links: Traffic Manager → https://carla.readthedocs.io/en/latest/adv_traffic_manager/#:~:text=junction%20priority · checked 2026-11-16

**[MOSAIC-Site]** [V-partial] Eclipse MOSAIC project page, `https://eclipse.dev/mosaic/`. Home page only (EPL 2.0 stated). It describes a co-simulation framework that couples other simulators; nothing about intersection or route-choice models was read.
Links: Eclipse MOSAIC project page → https://eclipse.dev/mosaic/ · checked 2026-11-16

**[BEAM-Docs]** [V] BEAM documentation, "About BEAM", `https://beam.readthedocs.io/en/latest/about.html`. Read for the AgentSim and PhysSim structure and the within-day choice description. The project page is hosted by Berkeley Lab (`https://transportation.lbl.gov/beam/`).
Links: About BEAM → https://beam.readthedocs.io/en/latest/about.html · checked 2026-11-16

---

## 8. Emissions and fuel models

**[Ahn2002]** [V] Ahn, K., Rakha, H., Trani, A., Van Aerde, M. (2002). Estimating vehicle fuel consumption and emissions based on instantaneous speed and acceleration levels. *Journal of Transportation Engineering* 128(2), 182–190. DOI 10.1061/(ASCE)0733-947X(2002)128:2(182) (Crossref confirms all four authors, venue and pages). A discussion and closure exist (J. Transp. Eng. 129(5), 578–581, 2003).
Links: Estimating vehicle fuel consumption and emissions based on instantaneous speed and acceleration levels → https://doi.org/10.1061/%28ASCE%290733-947X%282002%29128:2%28182%29 · checked 2026-11-16
This is the VT-Micro model. The "within about 2.5% of measurement" and "emissions errors 3–33%" claims are from pass-1 snippets and were not re-read. The model form is `ln(MOE) = Σ_i Σ_j L_ij v^i a^j` (**unchecked - from memory**; I recall separate coefficient sets for acceleration and deceleration, not verified).
**Caveat:** fitted on 5 light-duty cars and 3 light-duty trucks (version 1). Version 2 used 60 vehicles (thesis). Not representative of the current US fleet, and EVs are absent.

**[Rakha2011]** [V] Rakha, H.A., Ahn, K., Moran, K., Saerens, B., Van den Bulck, E. (2011). Virginia Tech comprehensive power-based fuel consumption model: Model development and testing. *Transportation Research Part D* 16(7), 492–503. DOI 10.1016/j.trd.2011.05.008 (Crossref; the pass-1 pages were correct).
Links: Virginia Tech comprehensive power-based fuel consumption model: Model development and testing → https://doi.org/10.1016/j.trd.2011.05.008 · checked 2026-11-16
A power-based fuel model that avoids the "bang-bang" optimum of other power-based models. R² above 0.90 against in-field measurements. A TRB 2011 paper (11-1009) is the earlier version.
**Use:** the recommended lightweight fuel/CO₂ model for v1 (a handful of per-vehicle coefficients, computed from speed and acceleration).

**VT-CPFM equations** (**Checked against:** Edwardes, Virginia Tech MS thesis on diesel bus fuel consumption, vtechworks.lib.vt.edu handle 10919/49707, Section 2.4 Eq. 2-1 to 2-6, which restates Rakha et al. 2011 for light-duty vehicles; read from the rendered page image; [Rakha2011] itself was not read):

```
P(t)  = [ (R(t) + 1.04 m a(t)) / (3600 η_d) ] * v(t)            P in kW, m in kg, a in m/s², v in km/h
R(t)  = (ρ/25.92) C_d C_h A_f v(t)² + 9.8066 m (C_r/1000)(c1 v(t) + c2) + 9.8066 m G(t)     (N)
FC(t) = α0 + α1 P + α2 P²   if P >= 0 ;     α0   if P < 0              (fuel rate, L/s)
```

- `ρ` = 1.2256 kg/m³ at sea level and 15 °C, `C_d` drag coefficient, `C_h = 1 - 0.085 H` (H elevation in km), `A_f` frontal area (m²), `G` grade, `C_r, c1, c2` rolling-resistance parameters, `η_d` driveline efficiency. The 1.04 is `1 + 0.04` rotational-mass factor (0.1 is used for heavy vehicles).
- The α coefficients come from EPA city/highway fuel use: `α0 = max( P_mfo ω_idle d / (22164 Q N), [ (F_city − F_hwy P_city/P_hwy) − ε(P²_city − P²_hwy P_city/P_hwy) ] / [ T_city − T_hwy P_city/P_hwy ] )`, then α2 from Eq. 2-5, and α1 = (F_hwy − T_hwy α0 − P²_hwy α2)/P_hwy. ε = 1e-6 for light-duty vehicles (1e-8 for buses) forces α2 > 0, so the polynomial is convex and has no "bang-bang" optimum.
- Practical implication: a fuel rate that needs only vehicle mass, drag/frontal area, rolling-resistance constants and four EPA fuel/cycle numbers. Park, Rakha, Ahn, Moran (2013), *Int. J. Transportation Science and Technology* 2(4), 317–336, DOI 10.1260/2046-0430.2.4.317 (Crossref), is the calibration paper; a pass-1 search summary reports R² about 0.96 against EPA ratings. Not read.

**[EPA-MOVES]** [V-partial] US EPA. MOVES (Motor Vehicle Emission Simulator) technical reports, for example EPA-420-R-20-019 (Nov 2020) and EPA-420-R-24-016 (Nov 2024). The report titles were not captured.
Links: MOVES (Motor Vehicle Emission Simulator) technical reports → https://www.epa.gov/moves/moves-onroad-technical-reports · checked 2026-11-16
Operating mode bins from vehicle specific power (VSP) and instantaneous speed. 23 bins in earlier versions. Whether MOVES5 changed the bin structure was **not confirmed**.
The "MOVES-lite" route is a lookup table (bins by VSP and speed) times a per-bin rate. The EPA VSP page says the VSP coefficients vary by source type.

**[HBEFA]** [V] INFRAS / UBA. Handbook Emission Factors for Road Transport (HBEFA), 4.2 (January 2022) and 5.1 (Oct 2025).
Links: Handbook Emission Factors for Road Transport (HBEFA) → https://www.hbefa.net/ · checked 2026-11-16
Factors by vehicle category and *traffic situation* (road type, speed limit, level of service), not per-second dynamics. It is the standard in the DACH countries, and SUMO has HBEFA emission classes.
**Use:** suited to link-average emissions, not to a second-by-second model. A license is required for the online tool.
The PHEM/HBEFA3 paper (Hausberger et al. 2009) was searched for and **not found**, so it is not cited.

**Not found:** a single "lightweight microsim" emissions comparison paper. A design choice (VSP-bin lookup, VT-CPFM, or link-average HBEFA) has to be made without a verified head-to-head benchmark.

---

## 9. Recommended v1 stack (summary, keyed to the entries above)

| Layer | Choice | Keys | Equation check status |
|---|---|---|---|
| Car following | IDM with the CAH/ACC blend (or IDM+, unchecked) for cut-ins, ballistic update with stopping rule, dt about 0.2 s, parameter heterogeneity from calibrated posteriors | [Treiber2000], [Treiber2013], [Kesting2010], [Schakel2010], [Treiber2015], [Zhang2024] | IDM, CAH/ACC, ballistic: checked. IDM+: unchecked. |
| Lane change | MOBIL on arterials only, p about 0.2, b_safe 4, threshold 0.2 | [Kesting2007] | Checked (secondary full-text sources) |
| Signals | Fixed-time Webster plans for baseline, max-pressure for "adaptive" | [Webster1958], [Varaiya2013], [Kouvelas2014] | Cycle formula and max-pressure: checked. Full Webster delay: unchecked. |
| Unsignalized | Gap acceptance with HCM-style t_c and t_f, FCFS for AWSC | [Brilon1999], [HCM7] | Capacity form and TWSC defaults: checked via FHWA/PTV reproductions. AWSC: unchecked. |
| Roundabouts | Gap acceptance on circulating flow; entry capacity 1130 exp(-0.001 v_c) as a check | [Rodegerdts2007], [Rodegerdts2010], [Retting2001] | Checked via a secondary report |
| Routing | Iterative equilibrium (MSA) on simulated travel times | [Wardrop1952], [Peeta2001], [Cabannes2019] | n/a |
| Demand | LODES + ACS commute pipeline for work trips; other trip purposes need another source | [LODES], [Sen2025] | n/a |
| Validation | Network MFD plausibility | [Geroliminis2008], [Loder2019] | n/a |
| External context for fixed-demand results | London LTN monitoring: inside about −47% on average, boundary roads about unchanged on average with wide spread. Context for the caveat, not a target for any local result | [Thomas2024], [Cairns2002], [Furlong2026] | n/a |
| Safety | TTC and PET; pedestrian severity (AIS 4+) from speed; cyclist severity (MAIS 3+) from closing speed in supported geometry; the two are not combined | [Hayward1972], [Allen1978], [Mahmud2017], [Tefft2013], [Lubbe2022], [Elvik2009] | Tefft: abstract checked. Lubbe: abstract checked; closing-speed computation and impact configurations not confirmed at the full text. Elvik: rural exponents checked, urban not obtained. TTC/PET: unchecked. |
| Emissions | VT-CPFM or VSP-bin lookup | [Rakha2011], [EPA-MOVES] | VT-CPFM: checked via a thesis restatement |
| Pedestrians and cyclists | Social-force or rule-based hybrid | [Helbing1995], [Anvari2015], [Twaddle2016], [Kaths2023], [Zeng2014] | Not implemented from equations yet |

## 10. Gaps and items still needing follow-up

Resolved in pass 2: author/venue/DOI for [Bock2020], [Zhang2022], [Zhang2024], [Mercader2020], [Huang2002], [Hymel2019], [Twaddle2014], [Ahn2002], [Verlinghieri2025], [Grigoropoulos2019], [Kouvelas2014]; IDM, CAH, ballistic, MOBIL, max-pressure, Tefft, VT-CPFM equations and the TWSC base values checked. Partly filled: LODES-to-OD, cyclist models, pedestrian crossing, LTN simulation, rat-running, bike lanes (sections 4.3, 5.1, 5.1b, 5.3, 6).

Still open:

1. **Equations not checked against a primary source:** IDM+ (Schakel 2010, paywalled), Webster's three-term delay formula, HCM AWSC saturation headways, HCM 6/7 TWSC tables (only secondary reproductions), roundabout default t_c/t_f, TTC/PET definitions and thresholds, VT-Micro form, BPR (primary not seen).
2. **Elvik urban exponents** (and the 2013 re-parameterization): TØI and ScienceDirect were blocked. Use Nilsson 2/3/4 as a documented default meanwhile.
3. **No verified source** for: a MOBIL calibration on highD or pNEUMA; a peer-reviewed speed-hump diversion study; a multi-site peer-reviewed bike-lane delay study; a cyclist-microsimulation review 2018–2026; a LODES-to-microsim-trips methods paper beyond the [Sen2025] preprint; an LTN microsimulation with street-scale modal filters; a peer-reviewed measurement of app-induced residential cut-through; an HBEFA/PHEM paper.
4. **Metadata-only entries** tagged [V-meta] have not had their full text read. Entries with no Crossref DOI that cannot be re-checked: [Webster1958], [Webster1966], [Beckmann1956], [BPR1964], [Hayward1972], [Sunkari2004], [Rodegerdts2010], [Rodegerdts2007], [HCM7], [EPA-MOVES].
5. A/B Street has no paper. NGSIM has no standalone verified dataset entry.
6. Fetch restrictions that remained in pass 2: `doi.org` (403), ScienceDirect, SAGE, IEEE, TRB, NAP, TØI brage, journals behind paywalls. These would need to be opened by a person with access.
