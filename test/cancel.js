import _Cancel from '../lib/cancel.js';
import _chai from 'isotropic-dev-dependencies/lib/chai.js';
import _Error from 'isotropic-error';
import _test from 'node:test';

_test.describe('Cancel', () => {
    _test.it('should construct cancel instances', () => {
        _chai.expect(_Cancel).to.be.a('function');
        _chai.expect(_Cancel).to.have.property('name').that.equals('Cancel');

        const cancel = new _Cancel();

        _chai.expect(cancel).to.be.a('Cancel');
        _chai.expect(cancel).to.be.an.instanceOf(_Cancel);
        _chai.expect(cancel).to.have.property('canceled', false);
        _chai.expect(cancel).to.have.property('completed', false);
        _chai.expect(cancel.cancel).to.be.a('function');
        _chai.expect(cancel.complete).to.be.a('function');
        _chai.expect(cancel[Symbol.dispose]).to.be.a('function');
    });

    _test.it('should be a cancel object factory', () => {
        const cancel = _Cancel();

        _chai.expect(cancel).to.be.an.instanceOf(_Cancel);
        _chai.expect(cancel).to.have.property('canceled', false);
        _chai.expect(cancel).to.have.property('completed', false);
        _chai.expect(cancel.cancel).to.be.a('function');
        _chai.expect(cancel.complete).to.be.a('function');
        _chai.expect(cancel[Symbol.dispose]).to.be.a('function');
    });

    _test.it('should execute onCancel with a CanceledError when canceled without a reason', () => {
        let canceledError = null;

        const cancel = _Cancel({
            onCancel: ({
                error,
                silent
            }) => {
                canceledError = error;

                _chai.expect(silent).to.equal(false);
            }
        });

        _chai.expect(cancel.cancel()).to.equal(cancel);

        _chai.expect(canceledError).to.be.an.instanceOf(_Error);
        _chai.expect(canceledError).to.have.property('message', 'Task canceled');
        _chai.expect(canceledError).to.have.property('name', 'CanceledError');

        _chai.expect(cancel).to.have.property('canceled', true);
        _chai.expect(cancel).to.have.property('completed', true);
    });

    _test.it('should execute onCancel with the given reason', () => {
        let canceledError = null;

        const reason = _Error({
            message: 'Custom reason',
            name: 'CustomError'
        });

        _Cancel({
            onCancel: ({
                error
            }) => {
                canceledError = error;
            }
        }).cancel({
            reason
        });

        _chai.expect(canceledError).to.equal(reason);
    });

    _test.it('should use the configured subject and details in generated errors', () => {
        let canceledError = null;

        _Cancel({
            details: {
                a: 1
            },
            onCancel: ({
                error
            }) => {
                canceledError = error;
            },
            subject: 'Some process'
        }).cancel();

        _chai.expect(canceledError).to.have.property('details').that.deep.equals({
            a: 1
        });
        _chai.expect(canceledError).to.have.property('message', 'Some process canceled');
        _chai.expect(canceledError).to.have.property('name', 'CanceledError');
    });

    _test.it('should execute onCancel with an AbortError when canceled with an aborted signal', () => {
        let canceledError = null;

        const abortController = new AbortController(),
            abortReason = _Error({
                message: 'Abort reason',
                name: 'AbortReasonError'
            }),
            cancel = _Cancel({
                onCancel: ({
                    error
                }) => {
                    canceledError = error;
                },
                subject: 'Some process'
            });

        abortController.abort(abortReason);

        _chai.expect(cancel.cancel({
            signal: abortController.signal
        })).to.equal(cancel);

        _chai.expect(canceledError).to.be.an.instanceOf(_Error);
        _chai.expect(canceledError).to.have.property('error', abortReason);
        _chai.expect(canceledError).to.have.property('message', 'Some process aborted');
        _chai.expect(canceledError).to.have.property('name', 'AbortError');
    });

    _test.it('should register a signal that is not yet aborted and cancel upon abort', () => {
        let canceledError = null;

        const abortController = new AbortController(),
            cancel = _Cancel({
                onCancel: ({
                    error
                }) => {
                    canceledError = error;
                }
            });

        _chai.expect(cancel.cancel({
            signal: abortController.signal
        })).to.equal(cancel);

        _chai.expect(cancel).to.have.property('canceled', false);
        _chai.expect(cancel).to.have.property('completed', false);
        _chai.expect(canceledError).to.equal(null);

        abortController.abort();

        _chai.expect(cancel).to.have.property('canceled', true);
        _chai.expect(cancel).to.have.property('completed', true);
        _chai.expect(canceledError).to.be.an.instanceOf(_Error);
        _chai.expect(canceledError).to.have.property('name', 'AbortError');
    });

    _test.it('should accept a signal in the constructor config', () => {
        {
            const abortController = new AbortController(),
                cancel = _Cancel({
                    signal: abortController.signal
                });

            _chai.expect(cancel).to.have.property('canceled', false);

            abortController.abort();

            _chai.expect(cancel).to.have.property('canceled', true);
        }

        {
            let canceledError = null;

            const abortController = new AbortController();

            abortController.abort();

            _chai.expect(_Cancel({
                onCancel: ({
                    error
                }) => {
                    canceledError = error;
                },
                signal: abortController.signal
            })).to.have.property('canceled', true);

            _chai.expect(canceledError).to.have.property('name', 'AbortError');
        }
    });

    _test.it('should register multiple signals and ignore duplicate registrations', () => {
        let cancelCount = 0;

        const abortControllerA = new AbortController(),
            abortControllerB = new AbortController(),
            cancel = _Cancel({
                onCancel: () => {
                    cancelCount += 1;
                }
            });

        cancel.cancel({
            signal: abortControllerA.signal
        });

        cancel.cancel({
            signal: abortControllerA.signal
        });

        cancel.cancel({
            signal: abortControllerB.signal
        });

        _chai.expect(cancel).to.have.property('canceled', false);

        abortControllerB.abort();

        _chai.expect(cancel).to.have.property('canceled', true);
        _chai.expect(cancelCount).to.equal(1);

        abortControllerA.abort();

        _chai.expect(cancelCount).to.equal(1);
    });

    _test.it('should not cancel after being completed', () => {
        let cancelCount = 0;

        const abortController = new AbortController(),
            cancel = _Cancel({
                onCancel: () => {
                    cancelCount += 1;
                }
            });

        cancel.cancel({
            signal: abortController.signal
        });

        _chai.expect(cancel.complete()).to.equal(cancel);

        _chai.expect(cancel).to.have.property('canceled', false);
        _chai.expect(cancel).to.have.property('completed', true);

        abortController.abort();
        cancel.cancel();
        cancel.complete();

        _chai.expect(cancel).to.have.property('canceled', false);
        _chai.expect(cancel).to.have.property('completed', true);
        _chai.expect(cancelCount).to.equal(0);
    });

    _test.it('should not cancel again after being canceled', () => {
        let cancelCount = 0;

        const cancel = _Cancel({
            onCancel: () => {
                cancelCount += 1;
            }
        });

        cancel.cancel();
        cancel.cancel();

        _chai.expect(cancelCount).to.equal(1);
    });

    _test.it('should execute onCancel without an error when canceled silently', () => {
        let executedWith = null;

        const cancel = _Cancel({
            onCancel: config => {
                executedWith = config;
            }
        });

        cancel.cancel({
            reason: _Error({
                message: 'Ignored reason'
            }),
            silent: true
        });

        _chai.expect(executedWith).to.have.property('error', void null);
        _chai.expect(executedWith).to.have.property('silent', true);
        _chai.expect(cancel).to.have.property('canceled', true);
    });

    _test.it('should remember the silent option per signal registration', () => {
        let executedWith = null;

        const abortController = new AbortController();

        _Cancel({
            onCancel: config => {
                executedWith = config;
            }
        }).cancel({
            signal: abortController.signal,
            silent: true
        });

        abortController.abort();

        _chai.expect(executedWith).to.have.property('error', void null);
        _chai.expect(executedWith).to.have.property('silent', true);
    });

    _test.it('should allow cancellation without an onCancel function', () => {
        const cancel = _Cancel();

        cancel.cancel();

        _chai.expect(cancel).to.have.property('canceled', true);
        _chai.expect(cancel).to.have.property('completed', true);
    });

    _test.it('should complete upon disposal', () => {
        let canceledError = null;

        {
            using cancel = _Cancel({ // eslint-disable-line no-unused-vars -- The variable exists to test disposal.
                onCancel: ({
                    error
                }) => {
                    canceledError = error;
                }
            });
        }

        _chai.expect(canceledError).to.equal(null);
    });
});

_test.describe('Cancel.abortError', () => {
    _test.it('should create a standardized AbortError', () => {
        const abortController = new AbortController(),
            abortReason = _Error({
                message: 'Abort reason'
            });

        abortController.abort(abortReason);

        {
            const error = _Cancel.abortError({
                details: {
                    a: 1
                },
                signal: abortController.signal,
                subject: 'Some process'
            });

            _chai.expect(error).to.be.an.instanceOf(_Error);
            _chai.expect(error).to.have.property('details').that.deep.equals({
                a: 1
            });
            _chai.expect(error).to.have.property('error', abortReason);
            _chai.expect(error).to.have.property('message', 'Some process aborted');
            _chai.expect(error).to.have.property('name', 'AbortError');
        }

        {
            const error = _Cancel.abortError();

            _chai.expect(error).to.have.property('error', void null);
            _chai.expect(error).to.have.property('message', 'Task aborted');
            _chai.expect(error).to.have.property('name', 'AbortError');
        }
    });
});

_test.describe('Cancel.canceledError', () => {
    _test.it('should create a standardized CanceledError', () => {
        {
            const error = _Cancel.canceledError({
                details: {
                    a: 1
                },
                subject: 'Some process'
            });

            _chai.expect(error).to.be.an.instanceOf(_Error);
            _chai.expect(error).to.have.property('details').that.deep.equals({
                a: 1
            });
            _chai.expect(error).to.have.property('message', 'Some process canceled');
            _chai.expect(error).to.have.property('name', 'CanceledError');
        }

        {
            const error = _Cancel.canceledError();

            _chai.expect(error).to.have.property('message', 'Task canceled');
            _chai.expect(error).to.have.property('name', 'CanceledError');
        }
    });
});
