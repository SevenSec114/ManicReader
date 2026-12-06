# ManicRead
Previous repository: https://github.com/SevenSec114/ManicRead, now re-written in React/TypeScript.

## Overview

The Linux version of [ManicTime](https://www.manictime.com/download/linux) does not render a UI locally - it only provides timeline tracking for each application, ultimately generating a `sqlite` database file (typically located in `~/.config/manictime/`), along with a `Screenshots` directory for storage.

Only `ManicTimeReports.db` is used and read as the data source, the backend searches the `Screenshots` directory to display images. The interface is rendered as a web page.

## Features

- **Daily**: Track by specific date
  ![](./img/daily.png)

- **Period**: Track by time range
  ![](./img/period.png)

## Usage

> [!NOTE]
> ManicTime data files are typically stored in `~/.config/manictime/`. If the path has been modified, check your actual location.

### Clone

```sh
git clone https://github.com/SevenSec114/ManicReader.git
```

### Dependencies

```sh
npm install
```

### Run

```sh
npm run dev
```

Or if you prefer to run a built version:
```sh
npm run build
```

```sh
npm run start
```