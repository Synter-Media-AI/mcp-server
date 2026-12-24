# Google Ads Audience Reference

Quick reference for B2B In-Market, Affinity, and Demographic targeting.

## B2B In-Market Audiences

Users actively researching or considering purchase in these categories.

### Business Software & Technology

| Audience Name | Category | Best For |
|--------------|----------|----------|
| Business Software | Enterprise | General B2B software |
| CRM Software | Sales | Sales teams, pipeline tools |
| Marketing Automation Software | Marketing | Email, campaigns, automation |
| Project Management Software | Productivity | Team collaboration |
| Accounting & Finance Software | Finance | CFOs, finance teams |
| HR Management Software | HR | People operations |
| E-commerce Solutions | E-commerce | Online retailers |
| Web Hosting & Domain Services | IT | Technical buyers |

### Business Services

| Audience Name | Category | Best For |
|--------------|----------|----------|
| Business Services | Professional Services | Service providers |
| Advertising & Marketing Services | Marketing | Agencies, consultants |
| Financial Services | Finance | Financial products |
| Legal Services | Legal | Legal tech |
| Business Consulting | Consulting | Strategy, ops consulting |

### Enterprise Technology

| Audience Name | Category | Best For |
|--------------|----------|----------|
| Cloud Computing Services | IT | SaaS, infrastructure |
| Enterprise Networking | IT | Network solutions |
| Business Security Solutions | Security | Cybersecurity |
| Data Analytics & BI | Data | Analytics platforms |

## Affinity Audiences

Users with long-term interests in these categories.

### Business & Professional

| Audience Name | Description | Best For |
|--------------|-------------|----------|
| Business Professionals | Career-focused individuals | B2B general |
| Small Business Owners | Entrepreneurs, SMB owners | SMB products |
| Corporate Executives | C-suite, senior leaders | Enterprise sales |
| Marketing Professionals | Marketing roles | Marketing tools |

### Technology

| Audience Name | Description | Best For |
|--------------|-------------|----------|
| Tech Early Adopters | Early tech adopters | New products |
| IT Professionals | Technical roles | IT solutions |
| Software Developers | Engineers, developers | Developer tools |

### Finance

| Audience Name | Description | Best For |
|--------------|-------------|----------|
| Financial Planners | Finance professionals | Finance tools |
| Investment Professionals | Investment-focused | Investment platforms |

## Demographic Targeting Best Practices

### Age Groups

| Age Range | B2B Relevance |
|-----------|---------------|
| 18-24 | Entry-level, influencers (rarely decision-makers) |
| 25-34 | Individual contributors, team leads |
| 35-44 | Managers, directors (key decision-makers) |
| 45-54 | VPs, senior directors (budget authority) |
| 55-64 | Executives, C-suite (final approval) |
| 65+ | Board members, advisors (limited) |

**Recommended for B2B:** 25-54 for most products; 35-64 for enterprise sales

### Household Income

| Percentile | B2B Use Case |
|------------|--------------|
| Top 10% | C-suite, executives |
| 11-20% | Directors, senior managers |
| 21-30% | Managers, team leads |
| 31-40% | Individual contributors |
| Lower 50% | Rarely useful for B2B |

**Recommended:** Top 30% for B2B decision-makers

### Parental Status

Generally not relevant for B2B targeting. May exclude for efficiency but typically leave open.

### Gender

**Best Practice:** Leave unrestricted unless product has clear gender skew (e.g., women-focused leadership programs).

## Targeting Layer Strategies

### Discovery Campaigns (Awareness)

```
Affinity Audiences (broad interest)
+ Age 25-54
+ Household Income Top 30%
+ Custom Intent keywords (research terms)
```

### Performance Campaigns (Consideration)

```
In-Market Audiences (active shoppers)
+ Demographics (narrow)
+ Remarketing exclusions (non-converters)
+ Custom Intent URLs (competitor sites)
```

### Retargeting Campaigns (Conversion)

```
Remarketing Lists
+ Customer Match (existing leads)
+ Similar Audiences (deprecated → Optimized Targeting)
+ All demographics (already qualified)
```

## Audience Signals vs. Targeting

### Performance Max / Discovery

Use audiences as **signals** (suggestions, not restrictions):
- System uses signals to find similar users
- Broader reach but less control
- Include In-Market + Affinity + Custom

### Search / Display / YouTube

Use audiences as **targeting** (strict, observation, or exclusion):
- **Targeting:** Only show to audience members
- **Observation:** Show to all, bid adjust for audience
- **Exclusion:** Never show to audience members

### Recommended Bid Adjustments

| Audience Type | Observation Bid Adjustment |
|--------------|---------------------------|
| In-Market (high intent) | +20% to +50% |
| Affinity (interest) | +10% to +30% |
| Remarketing (warm) | +30% to +100% |
| Customer Match (known) | +50% to +150% |

## Custom Audience Best Practices

### Keywords

- Use 10-15 keywords minimum
- Mix branded and non-branded terms
- Include competitor names (where allowed)
- Add research/comparison terms: "best", "vs", "review", "comparison"

### URLs

- Target competitor websites
- Target industry publications
- Target review sites (G2, Capterra)
- Target industry forums/communities

### Example: B2B SaaS Custom Audience

**Name:** B2B SaaS Decision Makers

**Keywords:**
- marketing automation software
- crm comparison
- best b2b software
- enterprise saas
- business software reviews
- marketing tech stack

**URLs:**
- g2.com
- capterra.com
- trustradius.com
- martech.org
- chiefmartec.com

## Audience Exclusions

Always exclude:

1. **Existing customers** (unless upsell campaign)
2. **Recent converters** (30-90 day window)
3. **Competitors/employees** (via IP or domain targeting)
4. **Unqualified traffic** (bounced visitors <10s)

## Performance Benchmarks

Typical B2B audience performance:

| Metric | Poor | Average | Good | Excellent |
|--------|------|---------|------|-----------|
| CTR | <0.5% | 0.5-1% | 1-2% | >2% |
| CVR | <1% | 1-3% | 3-5% | >5% |
| CPA | >$200 | $100-200 | $50-100 | <$50 |

Note: Benchmarks vary significantly by industry and product price point.
