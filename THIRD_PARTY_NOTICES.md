# Third-party notices

Application logic, Angular UI, tests and synthetic media are original reference work. Frameworks and libraries retain their own licenses and are not represented as independently implemented here.

| Component                                          | Version                        | License                                | Use                                                             |
| -------------------------------------------------- | ------------------------------ | -------------------------------------- | --------------------------------------------------------------- |
| .NET / ASP.NET Core                                | SDK 10.0.405 / runtime 10.0.16 | MIT, with upstream third-party notices | C# runtime, cookie protection, hashing, CSRF and SignalR server |
| Entity Framework Core / Relational                 | 10.0.16                        | MIT                                    | PostgreSQL persistence and optimistic concurrency               |
| Npgsql EF provider / Npgsql                        | 10.0.4                         | PostgreSQL                             | PostgreSQL data provider                                        |
| Microsoft.AspNetCore.OpenApi                       | 10.0.16                        | MIT                                    | Actual generated route/request contract                         |
| Angular                                            | 22.3.3                         | MIT                                    | Customer and agent interface                                    |
| Angular CLI / build                                | 22.3.1                         | MIT                                    | Production frontend build                                       |
| TypeScript                                         | 6.0.3                          | Apache-2.0                             | Typed frontend source                                           |
| SignalR JavaScript client                          | 10.0.11                        | MIT                                    | Actual authenticated browser connection                         |
| RxJS / tslib                                       | 7.8.2 / 2.8.1                  | Apache-2.0 / 0BSD                      | Angular runtime dependencies                                    |
| pg                                                 | 8.23.1                         | MIT                                    | Native launcher database setup only; application uses Npgsql    |
| xUnit                                              | 2.9.3                          | Apache-2.0                             | C# policy and actual PostgreSQL checks                          |
| Microsoft.NET.Test.Sdk / xunit.runner.visualstudio | 18.13.0 / 4.0.2                | MIT / Apache-2.0                       | Test runner                                                     |
| Playwright                                         | 1.64.1                         | Apache-2.0                             | Actual browser tests and recording                              |

[DEPENDENCY_LICENSES.json](docs/DEPENDENCY_LICENSES.json) records all 426 locked npm entries, including optional platform packages, and 29 distinct locked NuGet package/version pairs across both projects. npm metadata includes MIT, Apache-2.0, ISC, BSD, MPL-2.0, CC-BY-4.0, BlueOak-1.0.0, Unlicense and 0BSD terms. NuGet metadata includes MIT, Apache-2.0 and the PostgreSQL License.

[caniuse-lite](https://github.com/browserslist/caniuse-lite), based on the [Can I Use](https://caniuse.com/) browser support data, is a CC-BY-4.0 build dependency. Attribution and license metadata remain with the installed package; no data modifications or bundled data redistribution are claimed in this source-only repository. [Lightning CSS](https://github.com/parcel-bundler/lightningcss) and its optional platform packages are MPL-2.0 build dependencies without vendored modifications. [xunit.abstractions 2.0.3](https://github.com/xunit/abstractions.xunit/blob/main/license.txt) uses Apache-2.0; its old package metadata links to an upstream license rather than declaring an SPDX expression.

PostgreSQL runs separately under the [PostgreSQL License](https://www.postgresql.org/about/licence/). SDKs, native binaries, node_modules, NuGet caches and compiled bundles are not published. Their own licenses and third-party notices remain part of their installed distributions.

Primary upstreams: [.NET](https://github.com/dotnet/aspnetcore), [EF Core](https://github.com/dotnet/efcore), [Npgsql](https://github.com/npgsql/efcore.pg), [Angular](https://github.com/angular/angular), [SignalR](https://github.com/dotnet/aspnetcore/tree/main/src/SignalR), [xUnit](https://github.com/xunit/xunit), [Playwright](https://github.com/microsoft/playwright).

System fonts, original CSS and text/geometric symbols are used. The recorded people, companies and conversations are synthetic. No customer assets, testimonials, paid fonts or stock media are included.

## Current 1.2 presentation

Current product screenshots are actual captures of original synthetic local workflows. Generated images under docs/design are labelled visual targets and are not product screenshots or browser evidence. System fonts are not redistributed. Locked dependency versions remain unchanged relative to the previous main release. Original dependency licenses and notices remain applicable.
