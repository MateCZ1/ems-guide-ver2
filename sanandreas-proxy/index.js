// sanandreas.ls-ems.workers.dev — the site's public address. This tiny worker
// only hands every request to the real one (ems-guide-ver2) through a service
// binding, so the site keeps its name, secrets, data and cron jobs.
export default {
  fetch(request, env) {
    return env.SITE.fetch(request);
  },
};
